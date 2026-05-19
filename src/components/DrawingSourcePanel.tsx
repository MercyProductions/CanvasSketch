import { Clock3, FileImage, Gauge, Image, Loader2, Route } from "lucide-react";
import { useCanvasStore } from "../store/canvasStore";
import type { DrawingPlan, HistoryItem, QuickDrawPresetKey, Region } from "../types/canvas";

function strokePath(points: Array<{ x: number; y: number }>, limit = 120) {
  return points
    .slice(0, limit)
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
}

function PathPreview({ drawingPlan }: { drawingPlan: DrawingPlan | null }) {
  if (!drawingPlan) {
    return <div className="region-grid h-full opacity-70" />;
  }

  const region: Region = drawingPlan.targetRegion;

  return (
    <svg className="absolute inset-0 h-full w-full" viewBox={`${region.x} ${region.y} ${region.width} ${region.height}`}>
      {drawingPlan.strokes.slice(0, 110).map((stroke) => (
        <path
          key={stroke.id}
          d={strokePath(stroke.points)}
          fill="none"
          stroke={
            stroke.priority === 1
              ? "rgba(244,247,251,0.96)"
              : stroke.priority === 2
                ? "rgba(88,191,255,0.9)"
                : "rgba(169,180,195,0.66)"
          }
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={stroke.priority === 1 ? 2.3 : stroke.priority === 2 ? 1.7 : 1.1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function historyIcon(item: HistoryItem) {
  if (item.kind === "preset") {
    return <Gauge size={15} />;
  }

  if (item.kind === "url") {
    return <Image size={15} />;
  }

  if (item.kind === "region") {
    return <Route size={15} />;
  }

  return <FileImage size={15} />;
}

function shortTime(timestamp: number) {
  const seconds = Math.max(1, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) {
    return "now";
  }

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m`;
  }

  return `${Math.round(minutes / 60)}h`;
}

export function DrawingSourcePanel() {
  const sourceImage = useCanvasStore((state) => state.sourceImage);
  const analysis = useCanvasStore((state) => state.analysis);
  const drawingPlan = useCanvasStore((state) => state.drawingPlan);
  const recentHistory = useCanvasStore((state) => state.recentHistory);
  const setSourceUrl = useCanvasStore((state) => state.setSourceUrl);
  const setPromptText = useCanvasStore((state) => state.setPromptText);
  const loadUrlImage = useCanvasStore((state) => state.loadUrlImage);
  const loadPromptDrawing = useCanvasStore((state) => state.loadPromptDrawing);
  const applyQuickPreset = useCanvasStore((state) => state.applyQuickPreset);
  const processingStatus = useCanvasStore((state) => state.processingStatus);
  const error = useCanvasStore((state) => state.error);
  const busy = /loading|analyzing|planning|reducing|updating|making/i.test(processingStatus);

  const reopenHistory = (item: HistoryItem) => {
    if (item.kind === "url") {
      setSourceUrl(item.detail);
      void loadUrlImage();
      return;
    }

    if (item.kind === "prompt") {
      setPromptText(item.detail);
      void loadPromptDrawing(item.detail);
      return;
    }

    if (item.kind === "preset") {
      void applyQuickPreset(item.detail as QuickDrawPresetKey);
    }
  };

  return (
    <section className="grid h-[260px] grid-cols-[minmax(0,1fr)_360px] gap-4">
      <div className="glass-panel flex min-w-0 gap-4 rounded-lg p-4">
        <div className="relative h-full w-52 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#05080D]">
          {sourceImage ? <img src={sourceImage.dataUrl} alt="" className="h-full w-full object-contain" /> : null}
          {!sourceImage ? <div className="region-grid h-full opacity-70" /> : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-3 flex items-center justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-semibold text-white">
                <FileImage size={18} className="text-blue-200" />
                <span className="truncate">{sourceImage?.name || "No drawing loaded"}</span>
              </div>
              <div className="mt-1 truncate text-xs text-[#687487]">
                {sourceImage ? `${sourceImage.width} x ${sourceImage.height}` : "Paste a URL, upload, or choose a library drawing"}
              </div>
            </div>
            {busy ? <Loader2 size={18} className="animate-spin text-cyan-200" /> : null}
          </div>

          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-lg border border-white/10 bg-[#05080D]/52 p-3">
              <div className="text-xs text-[#687487]">Alpha</div>
              <div className="mt-1 font-semibold text-white">{analysis?.hasAlpha ? "Detected" : "None"}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#05080D]/52 p-3">
              <div className="text-xs text-[#687487]">Drawable</div>
              <div className="mt-1 font-semibold text-cyan-100">
                {analysis ? `${Math.round(analysis.drawableRatio * 100)}%` : "0%"}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#05080D]/52 p-3">
              <div className="text-xs text-[#687487]">Strokes</div>
              <div className="mt-1 font-semibold text-white">{drawingPlan?.strokes.length.toLocaleString() || "0"}</div>
            </div>
          </div>

          <div className="mt-3 min-h-0 flex-1">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#687487]">
              <Clock3 size={14} />
              Recent
            </div>
            <div className="grid grid-cols-2 gap-2">
              {recentHistory.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#05080D]/50 px-3 py-2 text-left transition hover:border-cyan-300/25"
                  onClick={() => reopenHistory(item)}
                >
                  <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[#A9B4C3]">
                    <span className="text-cyan-200">{historyIcon(item)}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-xs text-[#687487]">{shortTime(item.createdAt)}</span>
                </button>
              ))}
              {!recentHistory.length ? (
                <div className="col-span-2 rounded-lg border border-white/10 bg-[#05080D]/50 px-3 py-3 text-sm text-[#687487]">
                  Recent sources will appear here.
                </div>
              ) : null}
            </div>
          </div>

          {error ? <div className="mt-2 text-sm font-medium text-red-200">{error}</div> : null}
        </div>
      </div>

      <div className="glass-panel relative overflow-hidden rounded-lg p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-semibold text-white">Drawing Preview</div>
            <div className="mt-0.5 text-xs text-[#687487]">Ignored pixels and planned path</div>
          </div>
          <div className="text-xs font-semibold text-cyan-100">{drawingPlan ? `${drawingPlan.points.length.toLocaleString()} pts` : "0 pts"}</div>
        </div>
        <div className="relative h-[154px] overflow-hidden rounded-lg border border-white/10 bg-[#05080D]">
          {sourceImage ? <img src={sourceImage.dataUrl} alt="" className="absolute inset-0 h-full w-full object-contain opacity-[0.36]" /> : null}
          {analysis ? (
            <>
              <img src={analysis.ignoredOverlayDataUrl} alt="" className="absolute inset-0 h-full w-full object-contain opacity-55" />
              <img src={analysis.drawablePreviewDataUrl} alt="" className="absolute inset-0 h-full w-full object-contain mix-blend-screen opacity-65" />
            </>
          ) : (
            <div className="region-grid h-full opacity-70" />
          )}
          <PathPreview drawingPlan={drawingPlan} />
          {drawingPlan?.budgetMs ? (
            <div className="absolute bottom-2 right-2 rounded-md border border-white/10 bg-black/60 px-2 py-1 text-xs font-semibold text-cyan-100">
              {Math.round(drawingPlan.estimatedMs / 1000)}s fit
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
