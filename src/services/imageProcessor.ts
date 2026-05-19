import type { DetectionSettings, SourceImage } from "../types/canvas";
import { analyzePngTransparency, loadImageElement } from "./pngDetection";
import { recognizeImage } from "./recognitionEngine";

const SUPPORTED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/bmp"]);

export async function sourceFromDataUrl(
  dataUrl: string,
  name: string,
  type: SourceImage["type"],
  mimeType: string,
  byteLength?: number,
  metadata?: SourceImage["metadata"]
): Promise<SourceImage> {
  const image = await loadImageElement(dataUrl);

  return {
    id: `${type}-${Date.now()}`,
    name,
    type,
    dataUrl,
    mimeType,
    width: image.naturalWidth,
    height: image.naturalHeight,
    byteLength,
    metadata
  };
}

export function readLocalImage(file: File): Promise<SourceImage> {
  return new Promise((resolve, reject) => {
    if (!SUPPORTED_MIME_TYPES.has(file.type)) {
      reject(new Error("Unsupported image type. Use PNG, JPG, WEBP, or BMP."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read local image."));
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result);
        resolve(await sourceFromDataUrl(dataUrl, file.name, "file", file.type, file.size, { title: file.name }));
      } catch (error) {
        reject(error);
      }
    };
    reader.readAsDataURL(file);
  });
}

export async function loadImageFromUrl(url: string): Promise<SourceImage> {
  if (!window.aegisApi) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Image request failed with ${response.status}.`);
    }

    const blob = await response.blob();
    if (!SUPPORTED_MIME_TYPES.has(blob.type)) {
      throw new Error("URL did not return a supported image type.");
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Unable to read remote image."));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(blob);
    });

    return sourceFromDataUrl(dataUrl, new URL(url).pathname.split("/").pop() || "Remote image", "url", blob.type, blob.size, {
      sourceUrl: url,
      title: new URL(url).pathname.split("/").pop() || undefined
    });
  }

  const result = await window.aegisApi.loadImageUrl(url);
  return sourceFromDataUrl(result.dataUrl, result.name, "url", result.mimeType, result.byteLength, {
    sourceUrl: result.sourceUrl || url,
    title: result.title || result.name,
    altText: result.altText
  });
}

export async function analyzeSource(source: SourceImage, settings: DetectionSettings) {
  const analysis = await analyzePngTransparency(source.dataUrl, settings);
  const recognition = recognizeImage(analysis, source);
  return { analysis, recognition };
}
