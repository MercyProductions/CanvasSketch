import type { DrawingPlan, DrawingSettings, Point, Region, Stroke } from "../types/canvas";

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function perpendicularDistance(point: Point, lineStart: Point, lineEnd: Point) {
  const length = distance(lineStart, lineEnd);
  if (length === 0) {
    return distance(point, lineStart);
  }

  return Math.abs(
    (lineEnd.y - lineStart.y) * point.x -
      (lineEnd.x - lineStart.x) * point.y +
      lineEnd.x * lineStart.y -
      lineEnd.y * lineStart.x
  ) / length;
}

function simplifyPath(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) {
    return points;
  }

  let maxDistance = 0;
  let splitIndex = 0;
  const lastIndex = points.length - 1;

  for (let index = 1; index < lastIndex; index += 1) {
    const currentDistance = perpendicularDistance(points[index], points[0], points[lastIndex]);
    if (currentDistance > maxDistance) {
      maxDistance = currentDistance;
      splitIndex = index;
    }
  }

  if (maxDistance <= epsilon) {
    return [points[0], points[lastIndex]];
  }

  const left = simplifyPath(points.slice(0, splitIndex + 1), epsilon);
  const right = simplifyPath(points.slice(splitIndex), epsilon);
  return [...left.slice(0, -1), ...right];
}

function smoothPath(points: Point[], amount: number) {
  if (amount <= 0 || points.length < 3) {
    return points;
  }

  const radius = Math.min(4, Math.max(1, Math.round(amount / 22)));
  return points.map((point, index) => {
    if (index === 0 || index === points.length - 1) {
      return point;
    }

    const start = Math.max(0, index - radius);
    const end = Math.min(points.length - 1, index + radius);
    let x = 0;
    let y = 0;
    let count = 0;

    for (let i = start; i <= end; i += 1) {
      x += points[i].x;
      y += points[i].y;
      count += 1;
    }

    return { x: x / count, y: y / count };
  });
}

function interpolatePath(points: Point[], spacing: number) {
  if (points.length < 2) {
    return points;
  }

  const output: Point[] = [points[0]];

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const segmentDistance = distance(previous, current);
    const steps = Math.max(1, Math.floor(segmentDistance / spacing));

    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;
      output.push({
        x: previous.x + (current.x - previous.x) * progress,
        y: previous.y + (current.y - previous.y) * progress
      });
    }
  }

  return output;
}

function samplePath(points: Point[], stride: number) {
  if (stride <= 1 || points.length <= 2) {
    return points;
  }

  const sampled = points.filter((_, index) => index === 0 || index === points.length - 1 || index % stride === 0);
  return sampled.length >= 2 ? sampled : points;
}

function limitPathPoints(points: Point[], maxPoints: number) {
  if (points.length <= maxPoints || maxPoints < 2) {
    return points;
  }

  const output: Point[] = [];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let index = 0; index < maxPoints; index += 1) {
    const point = points[Math.round(index * step)];
    const last = output[output.length - 1];
    if (!last || distance(last, point) > 0.2) {
      output.push(point);
    }
  }

  return output.length >= 2 ? output : [points[0], points[points.length - 1]];
}

function mapPointToRegion(point: Point, sourceWidth: number, sourceHeight: number, region: Region): Point {
  const scale = Math.min(region.width / Math.max(1, sourceWidth), region.height / Math.max(1, sourceHeight));
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const offsetX = region.x + (region.width - drawWidth) / 2;
  const offsetY = region.y + (region.height - drawHeight) / 2;

  return {
    x: Math.round(offsetX + point.x * scale),
    y: Math.round(offsetY + point.y * scale)
  };
}

function optimizeStrokeOrder(strokes: Stroke[]) {
  const remaining = strokes.slice();
  const ordered: Stroke[] = [];
  let cursor: Point | null = null;

  while (remaining.length) {
    let bestIndex = 0;
    let bestReverse = false;
    let bestDistance = Number.POSITIVE_INFINITY;

    remaining.forEach((stroke, index) => {
      const first = stroke.points[0];
      const last = stroke.points[stroke.points.length - 1];
      const priorityPenalty = (stroke.priority ?? 4) * 0.0001;
      const distanceToFirst = (cursor ? distance(cursor, first) : 0) + priorityPenalty;
      const distanceToLast = (cursor ? distance(cursor, last) : 0) + priorityPenalty;

      if (distanceToFirst < bestDistance) {
        bestDistance = distanceToFirst;
        bestIndex = index;
        bestReverse = false;
      }

      if (distanceToLast < bestDistance) {
        bestDistance = distanceToLast;
        bestIndex = index;
        bestReverse = true;
      }
    });

    const [next] = remaining.splice(bestIndex, 1);
    const points = bestReverse ? next.points.slice().reverse() : next.points;
    const orderedStroke = { ...next, points };
    ordered.push(orderedStroke);
    cursor = orderedStroke.points[orderedStroke.points.length - 1];
  }

  return ordered;
}

function removeDuplicatePoints(points: Point[]) {
  const output: Point[] = [];
  for (const point of points) {
    const last = output[output.length - 1];
    if (!last || distance(last, point) >= 0.75) {
      output.push(point);
    }
  }

  return output;
}

function prioritizeStrokes(strokes: Stroke[]) {
  const groups = [1, 2, 3, 4].map((priority) =>
    optimizeStrokeOrder(
      strokes
        .filter((stroke) => (stroke.priority ?? 4) === priority)
        .sort((a, b) => b.strength - a.strength)
    )
  );

  return groups.flat();
}

function estimateMs(strokes: Stroke[], settings: DrawingSettings) {
  const points = strokes.reduce((total, stroke) => total + stroke.points.length, 0);
  const pointsPerSecond = Math.max(25, settings.speed * 9);
  return Math.round(
    ((points / pointsPerSecond) * 1000 + points * settings.delayBetweenPoints) * settings.repeatCount
  );
}

function fitStrokesToBudget(strokes: Stroke[], settings: DrawingSettings) {
  const budgetMs = settings.timeBudgetMs;
  const originalEstimatedMs = estimateMs(strokes, settings);

  if (!budgetMs || originalEstimatedMs <= budgetMs) {
    return { strokes, estimatedMs: originalEstimatedMs, originalEstimatedMs, omittedStrokes: 0 };
  }

  const pointsPerSecond = Math.max(25, settings.speed * 9);
  const pointCostMs = 1000 / pointsPerSecond + settings.delayBetweenPoints;
  const maxPoints = Math.max(24, Math.floor(budgetMs / Math.max(1, settings.repeatCount) / pointCostMs));
  const compressed: Stroke[] = [];
  const candidates = strokes
    .map((stroke, index) => ({ stroke, index }))
    .sort((a, b) => {
      const priorityDelta = (a.stroke.priority ?? 4) - (b.stroke.priority ?? 4);
      if (priorityDelta !== 0) {
        return priorityDelta;
      }

      return b.stroke.strength - a.stroke.strength || a.index - b.index;
    });
  let pointTotal = 0;
  const urgency = Math.max(1, originalEstimatedMs / budgetMs);
  const tightBudget = budgetMs <= 15000;

  for (const { stroke } of candidates) {
    const priority = stroke.priority ?? 4;
    const baseStride = priority === 1 ? 1 : priority === 2 ? 2 : priority === 3 ? 3 : 5;
    const urgencyStride = Math.ceil(urgency * (priority === 1 ? 0.72 : priority === 2 ? 0.95 : priority === 3 ? 1.35 : 1.8));
    const stride = Math.max(baseStride, urgencyStride);
    const maxStrokePoints =
      priority === 1
        ? tightBudget
          ? 180
          : 280
        : priority === 2
          ? tightBudget
            ? 80
            : 150
          : tightBudget
            ? 34
            : 72;
    const points = limitPathPoints(samplePath(stroke.points, stride), maxStrokePoints);

    if (points.length < 2) {
      continue;
    }

    if (pointTotal + points.length > maxPoints) {
      const remaining = maxPoints - pointTotal;
      if (priority === 1 && remaining >= 12) {
        compressed.push({ ...stroke, points: limitPathPoints(points, remaining) });
        pointTotal = maxPoints;
      }

      if (pointTotal >= maxPoints) {
        break;
      }

      continue;
    }

    compressed.push({ ...stroke, points });
    pointTotal += points.length;

    if (pointTotal >= maxPoints) {
      break;
    }
  }

  let fitted = compressed.length ? compressed : strokes.slice(0, 1);
  let estimatedMs = estimateMs(fitted, settings);
  let trimStride = 2;

  while (estimatedMs > budgetMs && trimStride <= 8) {
    fitted = fitted
      .map((stroke) => ({
        ...stroke,
        points: limitPathPoints(samplePath(stroke.points, trimStride), Math.max(2, Math.floor(stroke.points.length / trimStride)))
      }))
      .filter((stroke) => stroke.points.length >= 2);

    if (!fitted.length) {
      fitted = strokes.slice(0, 1).map((stroke) => ({ ...stroke, points: limitPathPoints(stroke.points, 12) }));
      break;
    }

    estimatedMs = estimateMs(fitted, settings);
    trimStride += 1;
  }

  return {
    strokes: fitted,
    estimatedMs: estimateMs(fitted, settings),
    originalEstimatedMs,
    omittedStrokes: Math.max(0, strokes.length - fitted.length)
  };
}

export function createDrawingPlan(
  strokes: Stroke[],
  sourceWidth: number,
  sourceHeight: number,
  region: Region,
  settings: DrawingSettings
): DrawingPlan {
  const detailFactor = (100 - settings.contourDetail) / 100;
  const epsilon =
    (settings.mode === "simplified" ? 4.5 : settings.mode === "sketch" ? 2.6 : 1.4) +
    detailFactor * 4.2 +
    settings.skippedSmallDetails * 0.035;
  const spacing = Math.max(1, settings.pointSpacing);

  const mappedStrokes = strokes
    .map((stroke, index) => {
      const simplified = simplifyPath(stroke.points, epsilon);
      const smoothed = smoothPath(simplified, settings.smoothing);
      const interpolated = interpolatePath(smoothed, spacing);

      return {
        id: `plan-${index + 1}`,
        strength: stroke.strength,
        priority: stroke.priority ?? 4,
        category: stroke.category ?? "small-detail",
        points: removeDuplicatePoints(interpolated.map((point) => mapPointToRegion(point, sourceWidth, sourceHeight, region)))
      };
    })
    .filter((stroke) => stroke.points.length > 1);

  const prioritizedStrokes = prioritizeStrokes(mappedStrokes);
  const fitted = fitStrokesToBudget(prioritizedStrokes, settings);
  const points = fitted.strokes.flatMap((stroke) => stroke.points);

  return {
    mode: settings.mode,
    strokes: fitted.strokes,
    points,
    estimatedMs: fitted.estimatedMs,
    originalEstimatedMs: fitted.originalEstimatedMs,
    budgetMs: settings.timeBudgetMs,
    omittedStrokes: fitted.omittedStrokes,
    targetRegion: region
  };
}

export function formatDuration(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.round(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
