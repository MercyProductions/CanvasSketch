import { useEffect, useState } from "react";

interface DragState {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

function rectFromDrag(drag: DragState) {
  const x = Math.min(drag.startX, drag.currentX);
  const y = Math.min(drag.startY, drag.currentY);
  const width = Math.abs(drag.currentX - drag.startX);
  const height = Math.abs(drag.currentY - drag.startY);

  return { x, y, width, height };
}

export function RegionSelector() {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        void window.aegisApi?.cancelRegionSelection();
      }
    };

    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);

  const clientRect = drag ? rectFromDrag(drag) : null;

  return (
    <div
      className="h-screen w-screen cursor-crosshair bg-[#05080D]/42 text-white backdrop-blur-[1px]"
      onMouseDown={(event) => {
        setDragging(true);
        setDrag({
          startX: event.clientX,
          startY: event.clientY,
          currentX: event.clientX,
          currentY: event.clientY
        });
      }}
      onMouseMove={(event) => {
        if (!dragging) {
          return;
        }

        setDrag((current) =>
          current
            ? {
                ...current,
                currentX: event.clientX,
                currentY: event.clientY
              }
            : current
        );
      }}
      onMouseUp={(event) => {
        setDragging(false);
        if (!drag) {
          return;
        }

        const client = rectFromDrag({
          ...drag,
          currentX: event.clientX,
          currentY: event.clientY
        });

        if (client.width < 24 || client.height < 24) {
          setDrag(null);
          return;
        }

        const region = {
          x: Math.round(Math.min(drag.startX + window.screenX, event.clientX + window.screenX)),
          y: Math.round(Math.min(drag.startY + window.screenY, event.clientY + window.screenY)),
          width: Math.round(client.width),
          height: Math.round(client.height)
        };

        void window.aegisApi?.finishRegionSelection(region);
      }}
    >
      <div className="pointer-events-none absolute inset-0 region-grid opacity-50" />
      <div className="pointer-events-none absolute left-6 top-6 rounded-lg border border-cyan-300/30 bg-[#05080D]/78 px-4 py-3 shadow-[0_0_40px_rgba(88,191,255,0.14)]">
        <div className="text-sm font-semibold">Select drawing region</div>
        <div className="mt-1 text-xs text-[#A9B4C3]">Drag to lock the active canvas. Esc cancels.</div>
      </div>
      {clientRect ? (
        <div
          className="pointer-events-none absolute rounded-lg border border-cyan-200 bg-cyan-300/10 shadow-[0_0_45px_rgba(88,191,255,0.28)]"
          style={{
            left: clientRect.x,
            top: clientRect.y,
            width: clientRect.width,
            height: clientRect.height
          }}
        >
          <div className="absolute -top-8 left-0 rounded-md border border-white/10 bg-black/65 px-2 py-1 text-xs font-semibold text-cyan-100">
            {Math.round(clientRect.width)} x {Math.round(clientRect.height)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
