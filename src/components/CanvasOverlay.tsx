import type { DrawingPlan, Region } from "../types/canvas";

interface CanvasOverlayProps {
  region: Region;
  drawingPlan: DrawingPlan | null;
}

function strokePath(points: Array<{ x: number; y: number }>, limit = 160) {
  const clipped = points.slice(0, limit);
  if (!clipped.length) {
    return "";
  }

  return clipped.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
}

export function CanvasOverlay({ region, drawingPlan }: CanvasOverlayProps) {
  const previewStrokes = drawingPlan?.strokes.slice(0, 52) ?? [];

  return (
    <svg className="absolute inset-0 h-full w-full" viewBox={`${region.x} ${region.y} ${region.width} ${region.height}`}>
      <rect
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
        fill="rgba(8, 17, 29, 0.22)"
        stroke="rgba(88, 191, 255, 0.95)"
        strokeWidth={2}
        strokeDasharray="10 8"
        vectorEffect="non-scaling-stroke"
      />
      {previewStrokes.map((stroke) => (
        <path
          key={stroke.id}
          d={strokePath(stroke.points)}
          fill="none"
          stroke="rgba(244, 247, 251, 0.78)"
          strokeWidth={Math.max(1, 1.4 * stroke.strength)}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
