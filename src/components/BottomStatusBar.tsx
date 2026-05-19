import { Clock3, Dot, Gauge, PenLine, Route, Shield } from "lucide-react";
import { selectEstimatedTime, selectRuntime, useCanvasStore } from "../store/canvasStore";

export function BottomStatusBar() {
  const runtime = useCanvasStore(selectRuntime);
  const estimated = useCanvasStore(selectEstimatedTime);
  const pointsDrawn = useCanvasStore((state) => state.pointsDrawn);
  const strokesDrawn = useCanvasStore((state) => state.strokesDrawn);
  const engineStatus = useCanvasStore((state) => state.engineStatus);
  const processingStatus = useCanvasStore((state) => state.processingStatus);
  const currentAction = useCanvasStore((state) => state.currentAction);
  const active = engineStatus === "running";

  return (
    <footer className="flex h-[90px] items-center justify-between border-t border-white/10 bg-[#08111D]/95 px-6 shadow-[0_-24px_80px_rgba(0,0,0,0.28)]">
      <div className="flex items-center gap-4">
        <div className="grid h-12 w-12 place-items-center rounded-lg border border-white/10 bg-slate-950/40 text-slate-200">
          <Shield size={24} />
        </div>
        <div>
          <div className="font-semibold text-white">Aegis Canvas</div>
          <div className="mt-1 text-sm text-[#A9B4C3]">{processingStatus}</div>
        </div>
      </div>

      <div className="flex h-[50px] items-center divide-x divide-white/10 rounded-lg border border-white/10 bg-slate-950/35 px-4">
        <div className="flex items-center gap-2.5 pr-5">
          <Clock3 size={18} className="text-[#A9B4C3]" />
          <span className="text-sm text-[#A9B4C3]">Runtime</span>
          <span className="font-semibold text-emerald-300">{runtime}</span>
        </div>
        <div className="flex items-center gap-2.5 px-5">
          <PenLine size={18} className="text-[#A9B4C3]" />
          <span className="text-sm text-[#A9B4C3]">Points</span>
          <span className="font-semibold text-slate-100">{pointsDrawn.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2.5 px-5">
          <Route size={18} className="text-[#A9B4C3]" />
          <span className="text-sm text-[#A9B4C3]">Strokes</span>
          <span className="font-semibold text-slate-100">{strokesDrawn.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2.5 pl-5">
          <Gauge size={18} className="text-[#A9B4C3]" />
          <span className="text-sm text-[#A9B4C3]">ETA</span>
          <span className="font-semibold text-cyan-200">{estimated}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Dot
          size={34}
          className={active ? "text-blue-300 drop-shadow-[0_0_10px_rgba(88,191,255,0.7)]" : "text-slate-500"}
        />
        <div>
          <div className="font-semibold text-white">{active ? "Drawing Active" : "Ready"}</div>
          <div className="mt-1 max-w-44 truncate text-sm text-[#A9B4C3]">{active ? currentAction : "F8 emergency stop"}</div>
        </div>
      </div>
    </footer>
  );
}
