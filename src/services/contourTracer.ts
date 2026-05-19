import type { DetectionSettings, DrawMode, Stroke } from "../types/canvas";
import { createProcessedMask } from "./pngDetection";

interface TraceResult {
  width: number;
  height: number;
  strokes: Stroke[];
}

interface TraceOptions {
  contourDetail: number;
  skippedSmallDetails: number;
}

let neighborCacheKey = "";
let neighborCache: Array<number[] | undefined> = [];

function neighborsFor(index: number, width: number, height: number) {
  const key = `${width}x${height}`;
  if (neighborCacheKey !== key) {
    neighborCacheKey = key;
    neighborCache = [];
  }

  const cached = neighborCache[index];
  if (cached) {
    return cached;
  }

  const x = index % width;
  const y = Math.floor(index / width);
  const neighbors: number[] = [];

  for (let yy = -1; yy <= 1; yy += 1) {
    for (let xx = -1; xx <= 1; xx += 1) {
      if (xx === 0 && yy === 0) {
        continue;
      }

      const nextX = x + xx;
      const nextY = y + yy;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) {
        continue;
      }

      neighbors.push(nextY * width + nextX);
    }
  }

  neighborCache[index] = neighbors;
  return neighbors;
}

function componentFrom(mask: Uint8Array, start: number, visited: Uint8Array, width: number, height: number) {
  const stack = [start];
  const component: number[] = [];
  visited[start] = 1;

  while (stack.length) {
    const current = stack.pop()!;
    component.push(current);

    for (const next of neighborsFor(current, width, height)) {
      if (visited[next] || !mask[next]) {
        continue;
      }

      visited[next] = 1;
      stack.push(next);
    }
  }

  return component;
}

function pointFromIndex(index: number, width: number) {
  return { x: index % width, y: Math.floor(index / width) };
}

function degreeFor(index: number, component: Set<number>, width: number, height: number) {
  return neighborsFor(index, width, height).filter((neighbor) => component.has(neighbor)).length;
}

function pickNextPixel(current: number, previous: number | null, candidates: number[], width: number) {
  if (previous === null || candidates.length === 1) {
    return candidates[0];
  }

  const currentPoint = pointFromIndex(current, width);
  const previousPoint = pointFromIndex(previous, width);
  const directionX = currentPoint.x - previousPoint.x;
  const directionY = currentPoint.y - previousPoint.y;

  return candidates
    .map((candidate) => {
      const candidatePoint = pointFromIndex(candidate, width);
      const nextX = candidatePoint.x - currentPoint.x;
      const nextY = candidatePoint.y - currentPoint.y;
      const dot = directionX * nextX + directionY * nextY;
      const turnPenalty = Math.abs(directionX - nextX) + Math.abs(directionY - nextY);
      return { candidate, score: dot - turnPenalty * 0.2 };
    })
    .sort((a, b) => b.score - a.score)[0].candidate;
}

function simplifySample(points: Array<{ x: number; y: number }>, mode: DrawMode, options: TraceOptions) {
  const detailPenalty = Math.round((100 - options.contourDetail) / 24);
  const skipPenalty = Math.round(options.skippedSmallDetails / 24);
  const stride = (mode === "simplified" ? 4 : mode === "sketch" ? 3 : 2) + detailPenalty + skipPenalty;
  if (points.length <= stride * 2) {
    return points;
  }

  const sampled = points.filter((_, index) => index % stride === 0);
  const last = points.at(-1);
  if (last && sampled.at(-1) !== last) {
    sampled.push(last);
  }

  return sampled;
}

function orderedPathsFromComponent(componentPixels: number[], width: number, height: number, mode: DrawMode, options: TraceOptions) {
  const component = new Set(componentPixels);
  const unvisited = new Set(componentPixels);
  const paths: Array<Array<{ x: number; y: number }>> = [];
  const minimumPoints = mode === "simplified" ? 10 : 5;

  while (unvisited.size) {
    const endpoints = Array.from(unvisited).filter((index) => degreeFor(index, component, width, height) <= 1);
    let current = endpoints[0] ?? unvisited.values().next().value;
    let previous: number | null = null;
    const path: Array<{ x: number; y: number }> = [];

    while (current !== undefined && unvisited.has(current)) {
      path.push(pointFromIndex(current, width));
      unvisited.delete(current);

      const candidates = neighborsFor(current, width, height).filter((neighbor) => unvisited.has(neighbor));
      if (!candidates.length) {
        break;
      }

      const next = pickNextPixel(current, previous, candidates, width);
      previous = current;
      current = next;
    }

    if (path.length >= minimumPoints) {
      paths.push(simplifySample(path, mode, options));
    }
  }

  return paths;
}

function componentBounds(component: number[], width: number) {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = 0;
  let maxY = 0;

  for (const index of component) {
    const x = index % width;
    const y = Math.floor(index / width);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function categoryFor(componentSize: number, maxComponentSize: number, boundsArea: number): Pick<Stroke, "priority" | "category" | "strength"> {
  const relativeSize = componentSize / Math.max(1, maxComponentSize);

  if (relativeSize > 0.48 || boundsArea > 8000) {
    return { priority: 1, category: "main-outline", strength: 1 };
  }

  if (relativeSize > 0.16) {
    return { priority: 2, category: "defining-feature", strength: 0.82 };
  }

  if (componentSize > 24) {
    return { priority: 3, category: "large-internal", strength: 0.62 };
  }

  return { priority: 4, category: "small-detail", strength: 0.42 };
}

function traceConnected(mask: Uint8Array, width: number, height: number, mode: DrawMode, options: TraceOptions) {
  const visited = new Uint8Array(mask.length);
  const strokes: Stroke[] = [];
  const minimumPoints = (mode === "simplified" ? 12 : 7) + Math.round(options.skippedSmallDetails / 3.6);
  const maxStrokes = Math.round((mode === "full" ? 500 : 390) * (0.42 + options.contourDetail / 150));
  const components: number[][] = [];

  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index] || visited[index]) {
      continue;
    }

    const component = componentFrom(mask, index, visited, width, height);
    if (component.length < minimumPoints) {
      continue;
    }

    components.push(component);
  }

  const sortedComponents = components.sort((a, b) => b.length - a.length);
  const maxComponentSize = sortedComponents[0]?.length ?? 1;

  for (const component of sortedComponents) {
    const bounds = componentBounds(component, width);
    const meta = categoryFor(component.length, maxComponentSize, bounds.width * bounds.height);

    const paths = orderedPathsFromComponent(component, width, height, mode, options);
    for (const points of paths) {
      strokes.push({
        id: `stroke-${strokes.length + 1}`,
        points,
        strength: Math.min(1, Math.max(meta.strength ?? 0.35, points.length / 900)),
        priority: meta.priority,
        category: meta.category
      });

      if (strokes.length >= maxStrokes) {
        break;
      }
    }

    if (strokes.length >= maxStrokes) {
      break;
    }
  }

  return strokes;
}

function createFillStrokes(mask: Uint8Array, width: number, height: number, mode: DrawMode) {
  const strokes: Stroke[] = [];
  const yStep = mode === "full" ? 5 : 8;
  const minimumRun = mode === "full" ? 5 : 9;

  for (let y = 0; y < height; y += yStep) {
    let start = -1;

    for (let x = 0; x <= width; x += 1) {
      const drawable = x < width ? mask[y * width + x] === 1 : false;

      if (drawable && start === -1) {
        start = x;
      }

      if ((!drawable || x === width) && start !== -1) {
        const end = x - 1;
        if (end - start + 1 >= minimumRun) {
          strokes.push({
            id: `fill-${strokes.length + 1}`,
            points: [
              { x: start, y },
              { x: end, y }
            ],
            strength: 0.32,
            priority: 3,
            category: "large-internal"
          });
        }

        start = -1;
      }
    }
  }

  return strokes;
}

export async function traceImageContours(
  dataUrl: string,
  settings: DetectionSettings,
  mode: DrawMode,
  options: TraceOptions
): Promise<TraceResult> {
  const processed = await createProcessedMask(dataUrl, settings);
  const outlineStrokes = traceConnected(processed.edges, processed.width, processed.height, mode, options);

  if (mode === "full") {
    const fillStrokes = createFillStrokes(processed.drawable, processed.width, processed.height, mode);
    return {
      width: processed.width,
      height: processed.height,
      strokes: [...outlineStrokes, ...fillStrokes].slice(0, 760)
    };
  }

  if (mode === "sketch") {
    const sketchFill = createFillStrokes(processed.drawable, processed.width, processed.height, mode).filter(
      (_, index) => index % 2 === 0
    );

    return {
      width: processed.width,
      height: processed.height,
      strokes: [...outlineStrokes, ...sketchFill].slice(0, 520)
    };
  }

  return {
    width: processed.width,
    height: processed.height,
    strokes: outlineStrokes
  };
}
