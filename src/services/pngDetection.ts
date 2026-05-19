import type { DetectionSettings, PngAnalysis, Region } from "../types/canvas";

export interface ProcessedMask {
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  pixels: Uint8ClampedArray;
  drawable: Uint8Array;
  edges: Uint8Array;
  hasAlpha: boolean;
  transparentPixels: number;
  drawablePixels: number;
  edgePixels: number;
  bounds: Region | null;
}

const MAX_PROCESSING_SIZE = 520;
const processedMaskCache = new Map<string, ProcessedMask>();

function cacheKey(dataUrl: string, settings: DetectionSettings) {
  return [
    dataUrl.length,
    dataUrl.slice(0, 96),
    dataUrl.slice(-96),
    settings.alphaThreshold,
    settings.minimumDrawableSize,
    settings.sensitivity
  ].join("|");
}

function rememberMask(key: string, mask: ProcessedMask) {
  processedMaskCache.set(key, mask);
  if (processedMaskCache.size > 6) {
    const oldest = processedMaskCache.keys().next().value;
    if (oldest) {
      processedMaskCache.delete(oldest);
    }
  }
}

export function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to read image."));
    image.src = dataUrl;
  });
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function getProcessingSize(width: number, height: number) {
  const scale = Math.min(1, MAX_PROCESSING_SIZE / Math.max(width, height));

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

function removeSmallComponents(mask: Uint8Array, width: number, height: number, minimumSize: number) {
  if (minimumSize <= 1) {
    return mask;
  }

  const output = mask.slice();
  const visited = new Uint8Array(mask.length);
  const stack: number[] = [];
  const component: number[] = [];
  const neighbors = [-1, 1, -width, width];

  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index] || visited[index]) {
      continue;
    }

    stack.length = 0;
    component.length = 0;
    stack.push(index);
    visited[index] = 1;

    while (stack.length) {
      const current = stack.pop()!;
      component.push(current);
      const x = current % width;

      for (const offset of neighbors) {
        const next = current + offset;
        if (next < 0 || next >= mask.length || visited[next] || !mask[next]) {
          continue;
        }

        if ((offset === -1 && x === 0) || (offset === 1 && x === width - 1)) {
          continue;
        }

        visited[next] = 1;
        stack.push(next);
      }
    }

    if (component.length < minimumSize) {
      for (const pixel of component) {
        output[pixel] = 0;
      }
    }
  }

  return output;
}

function getLuma(pixels: Uint8ClampedArray, index: number) {
  return pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722;
}

function createEdgeMask(pixels: Uint8ClampedArray, drawable: Uint8Array, width: number, height: number, sensitivity: number) {
  const edges = new Uint8Array(width * height);
  const lumaThreshold = Math.max(14, 95 - sensitivity * 0.7);
  let edgePixels = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!drawable[index]) {
        continue;
      }

      const left = x > 0 ? drawable[index - 1] : 0;
      const right = x < width - 1 ? drawable[index + 1] : 0;
      const up = y > 0 ? drawable[index - width] : 0;
      const down = y < height - 1 ? drawable[index + width] : 0;
      let isEdge = !left || !right || !up || !down;

      if (!isEdge) {
        const pixelIndex = index * 4;
        const luma = getLuma(pixels, pixelIndex);
        const lumaRight = getLuma(pixels, (index + 1) * 4);
        const lumaDown = getLuma(pixels, (index + width) * 4);
        isEdge = Math.abs(luma - lumaRight) > lumaThreshold || Math.abs(luma - lumaDown) > lumaThreshold;
      }

      if (isEdge) {
        edges[index] = 1;
        edgePixels += 1;
      }
    }
  }

  return { edges, edgePixels };
}

function getBounds(mask: Uint8Array, width: number, height: number): Region | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!mask[y * width + x]) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1
  };
}

export async function createProcessedMask(dataUrl: string, settings: DetectionSettings): Promise<ProcessedMask> {
  const key = cacheKey(dataUrl, settings);
  const cached = processedMaskCache.get(key);
  if (cached) {
    return cached;
  }

  const image = await loadImageElement(dataUrl);
  const { width, height } = getProcessingSize(image.naturalWidth, image.naturalHeight);
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Canvas context is unavailable.");
  }

  context.drawImage(image, 0, 0, width, height);
  const imageData = context.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  const rawDrawable = new Uint8Array(width * height);
  let hasAlpha = false;
  let transparentPixels = 0;
  let drawablePixels = 0;

  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const alpha = pixels[pixel * 4 + 3];
    if (alpha < 255) {
      hasAlpha = true;
    }

    if (alpha <= settings.alphaThreshold) {
      transparentPixels += 1;
      continue;
    }

    rawDrawable[pixel] = 1;
    drawablePixels += 1;
  }

  const drawable = removeSmallComponents(
    rawDrawable,
    width,
    height,
    Math.max(1, Math.round(settings.minimumDrawableSize))
  );
  drawablePixels = drawable.reduce((total, value) => total + value, 0);

  const { edges, edgePixels } = createEdgeMask(pixels, drawable, width, height, settings.sensitivity);

  const mask = {
    width,
    height,
    sourceWidth: image.naturalWidth,
    sourceHeight: image.naturalHeight,
    pixels,
    drawable,
    edges,
    hasAlpha,
    transparentPixels,
    drawablePixels,
    edgePixels,
    bounds: getBounds(drawable, width, height)
  };

  rememberMask(key, mask);
  return mask;
}

function createPreview(mask: ProcessedMask, kind: "ignored" | "drawable" | "edges", outlineOnly: boolean) {
  const canvas = createCanvas(mask.width, mask.height);
  const context = canvas.getContext("2d");

  if (!context) {
    return "";
  }

  const imageData = context.createImageData(mask.width, mask.height);

  for (let pixel = 0; pixel < mask.width * mask.height; pixel += 1) {
    const outputIndex = pixel * 4;
    const sourceIndex = pixel * 4;
    const drawable = mask.drawable[pixel] === 1;
    const edge = mask.edges[pixel] === 1;

    if (kind === "ignored") {
      if (!drawable) {
        imageData.data[outputIndex] = 255;
        imageData.data[outputIndex + 1] = 60;
        imageData.data[outputIndex + 2] = 80;
        imageData.data[outputIndex + 3] = 158;
      } else {
        imageData.data[outputIndex] = mask.pixels[sourceIndex];
        imageData.data[outputIndex + 1] = mask.pixels[sourceIndex + 1];
        imageData.data[outputIndex + 2] = mask.pixels[sourceIndex + 2];
        imageData.data[outputIndex + 3] = Math.min(mask.pixels[sourceIndex + 3], 140);
      }
    }

    if (kind === "drawable") {
      if (outlineOnly ? edge : drawable) {
        imageData.data[outputIndex] = edge ? 88 : 244;
        imageData.data[outputIndex + 1] = edge ? 191 : 247;
        imageData.data[outputIndex + 2] = edge ? 255 : 251;
        imageData.data[outputIndex + 3] = edge ? 255 : 190;
      }
    }

    if (kind === "edges" && edge) {
      imageData.data[outputIndex] = 88;
      imageData.data[outputIndex + 1] = 191;
      imageData.data[outputIndex + 2] = 255;
      imageData.data[outputIndex + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

export async function analyzePngTransparency(dataUrl: string, settings: DetectionSettings): Promise<PngAnalysis> {
  const mask = await createProcessedMask(dataUrl, settings);
  const totalPixels = mask.width * mask.height;

  return {
    width: mask.sourceWidth,
    height: mask.sourceHeight,
    hasAlpha: mask.hasAlpha,
    transparentPixels: mask.transparentPixels,
    drawablePixels: mask.drawablePixels,
    transparentRatio: totalPixels ? mask.transparentPixels / totalPixels : 0,
    drawableRatio: totalPixels ? mask.drawablePixels / totalPixels : 0,
    edgePixels: mask.edgePixels,
    bounds: mask.bounds,
    ignoredOverlayDataUrl: createPreview(mask, "ignored", settings.outlineOnly),
    drawablePreviewDataUrl: createPreview(mask, "drawable", settings.outlineOnly),
    edgePreviewDataUrl: createPreview(mask, "edges", settings.outlineOnly),
    alphaThreshold: settings.alphaThreshold
  };
}
