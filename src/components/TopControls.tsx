import { Crosshair, Maximize2, Minus, Pause, Play, Square, X } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useCanvasStore } from "../store/canvasStore";
import { AegisStatusPill } from "./aegis/AegisPrimitives";

function ControlButton({
  children,
  tone,
  onClick
}: {
  children: ReactNode;
  tone: "primary" | "neutral" | "danger";
  onClick: () => void;
}) {
  const toneClass = {
    primary: "border-blue-300/30 bg-blue-600 text-white shadow-[0_0_26px_rgba(59,130,246,0.24)] hover:bg-blue-500",
    neutral: "border-white/10 bg-slate-950/45 text-slate-200 hover:border-blue-300/25 hover:bg-slate-900",
    danger: "border-red-400/25 bg-red-500/12 text-red-200 hover:bg-red-500/18"
  }[tone];

  return (
    <button
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold outline-none transition ${toneClass}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function TopControls() {
  const start = useCanvasStore((state) => state.start);
  const pause = useCanvasStore((state) => state.pause);
  const stop = useCanvasStore((state) => state.stop);
  const selectRegion = useCanvasStore((state) => state.selectRegion);
  const activeProfile = useCanvasStore((state) => state.activeProfile);
  const processingStatus = useCanvasStore((state) => state.processingStatus);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F6") {
        event.preventDefault();
        void start();
      }

      if (event.key === "F7") {
        event.preventDefault();
        void pause();
      }

      if (event.key === "F8") {
        event.preventDefault();
        void stop();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pause, start, stop]);

  return (
    <header className="app-drag relative flex h-[94px] items-center justify-between border-b border-white/10 px-6">
      <div className="flex items-center gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-white">Aegis Canvas</h1>
            <AegisStatusPill>{processingStatus}</AegisStatusPill>
          </div>
          <div className="mt-1 text-sm text-[#687487]">{activeProfile.target}</div>
        </div>
        <button
          className="app-no-drag inline-flex h-11 items-center gap-2 rounded-lg border border-cyan-300/24 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 transition hover:border-cyan-200/40 hover:bg-cyan-400/14"
          onClick={() => void selectRegion()}
        >
          <Crosshair size={17} />
          Set Region
        </button>
      </div>

      <div className="app-no-drag flex items-center gap-3">
        <ControlButton tone="primary" onClick={() => void start()}>
          <Play size={17} />
          Start (F6)
        </ControlButton>
        <ControlButton tone="neutral" onClick={() => void pause()}>
          <Pause size={17} />
          Pause (F7)
        </ControlButton>
        <ControlButton tone="danger" onClick={() => void stop()}>
          <Square size={15} fill="currentColor" />
          Stop (F8)
        </ControlButton>
      </div>

      <div className="app-no-drag absolute right-5 top-4 flex items-center gap-2">
        <button aria-label="Minimize" className="window-button" onClick={() => window.aegisWindow?.minimize()}>
          <Minus size={16} />
        </button>
        <button aria-label="Maximize" className="window-button" onClick={() => window.aegisWindow?.maximize()}>
          <Maximize2 size={14} />
        </button>
        <button
          aria-label="Close"
          className="window-button hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200"
          onClick={() => window.aegisWindow?.close()}
        >
          <X size={16} />
        </button>
      </div>
    </header>
  );
}
