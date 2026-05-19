import { Clock3, Gauge, Image, Route } from "lucide-react";
import { useCanvasStore } from "../store/canvasStore";
import type { HistoryItem, RegionMemoryItem } from "../types/canvas";

function historyIcon(item: HistoryItem | RegionMemoryItem) {
  if ("kind" in item && item.kind === "preset") {
    return <Gauge size={19} />;
  }

  if ("kind" in item && item.kind === "url") {
    return <Image size={19} />;
  }

  return <Route size={19} />;
}

function timeLabel(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function HistoryPage() {
  const recentHistory = useCanvasStore((state) => state.recentHistory);
  const recentRegions = useCanvasStore((state) => state.recentRegions);
  const entries = [
    ...recentHistory.slice(0, 8).map((item) => ({
      id: item.id,
      label: item.label,
      detail: item.detail,
      createdAt: item.createdAt,
      icon: historyIcon(item)
    })),
    ...recentRegions.slice(0, 5).map((item) => ({
      id: item.id,
      label: item.label,
      detail: `${item.region.x}, ${item.region.y}, ${item.region.width} x ${item.region.height}`,
      createdAt: item.createdAt,
      icon: historyIcon(item)
    }))
  ]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 10);

  return (
    <div className="glass-panel h-full rounded-lg p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">History</h2>
          <div className="mt-1 text-sm text-[#687487]">Compact recent sources and regions</div>
        </div>
        <Clock3 size={20} className="text-[#A9B4C3]" />
      </div>
      <div className="space-y-3">
        {entries.map((entry) => (
          <div key={entry.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-[#05080D]/50 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-blue-300/20 bg-blue-500/10 text-blue-200">
                {entry.icon}
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold text-white">{entry.label}</div>
                <div className="mt-1 truncate text-sm text-[#A9B4C3]">{entry.detail}</div>
              </div>
            </div>
            <div className="shrink-0 text-sm font-semibold text-cyan-100">{timeLabel(entry.createdAt)}</div>
          </div>
        ))}
        {!entries.length ? (
          <div className="rounded-lg border border-white/10 bg-[#05080D]/50 p-5 text-sm text-[#687487]">
            Recent images, URLs, prompts, and regions will appear here.
          </div>
        ) : null}
      </div>
    </div>
  );
}
