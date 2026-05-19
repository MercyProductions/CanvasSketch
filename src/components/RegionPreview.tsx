import { Crosshair, Expand, MousePointer2, ScanLine } from "lucide-react";
import { useEffect, useRef } from "react";
import { useCanvasStore } from "../store/canvasStore";
import type { Region, ScreenSource } from "../types/canvas";
import { CanvasOverlay } from "./CanvasOverlay";

function drawLiveRegion(video: HTMLVideoElement, canvas: HTMLCanvasElement, region: Region, source?: ScreenSource) {
  if (!video.videoWidth || !video.videoHeight) {
    return;
  }

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const outputWidth = Math.max(1, Math.round(region.width));
  const outputHeight = Math.max(1, Math.round(region.height));
  if (canvas.width !== outputWidth || canvas.height !== outputHeight) {
    canvas.width = outputWidth;
    canvas.height = outputHeight;
  }

  let sx = 0;
  let sy = 0;
  let sw = video.videoWidth;
  let sh = video.videoHeight;

  if (source?.displayBounds) {
    const scaleX = video.videoWidth / Math.max(1, source.displayBounds.width);
    const scaleY = video.videoHeight / Math.max(1, source.displayBounds.height);
    sx = Math.max(0, (region.x - source.displayBounds.x) * scaleX);
    sy = Math.max(0, (region.y - source.displayBounds.y) * scaleY);
    sw = Math.min(video.videoWidth - sx, region.width * scaleX);
    sh = Math.min(video.videoHeight - sy, region.height * scaleY);
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(video, sx, sy, Math.max(1, sw), Math.max(1, sh), 0, 0, canvas.width, canvas.height);
}

export function RegionPreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const regionRef = useRef<Region | null>(null);
  const sourceRef = useRef<ScreenSource | undefined>(undefined);
  const region = useCanvasStore((state) => state.region);
  const cursor = useCanvasStore((state) => state.cursor);
  const livePreview = useCanvasStore((state) => state.livePreview);
  const activeSourceId = useCanvasStore((state) => state.activeSourceId);
  const screenSources = useCanvasStore((state) => state.screenSources);
  const drawingPlan = useCanvasStore((state) => state.drawingPlan);
  const activeSource = screenSources.find((source) => source.id === activeSourceId);
  const targetName = activeSource?.name || "No target source";

  regionRef.current = region;
  sourceRef.current = activeSource;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function connectLiveCapture() {
      if (!activeSourceId || !navigator.mediaDevices?.getUserMedia || !videoRef.current) {
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            mandatory: {
              chromeMediaSource: "desktop",
              chromeMediaSourceId: activeSourceId,
              maxFrameRate: 20
            }
          } as unknown as MediaTrackConstraints
        });

        if (cancelled || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        let lastRenderAt = 0;
        const render = () => {
          const now = window.performance.now();
          if (now - lastRenderAt >= 50 && videoRef.current && canvasRef.current && regionRef.current) {
            drawLiveRegion(videoRef.current, canvasRef.current, regionRef.current, sourceRef.current);
            lastRenderAt = now;
          }

          animationRef.current = window.requestAnimationFrame(render);
        };

        render();
      } catch {
        stream?.getTracks().forEach((track) => track.stop());
      }
    }

    void connectLiveCapture();

    return () => {
      cancelled = true;
      if (animationRef.current) {
        window.cancelAnimationFrame(animationRef.current);
      }

      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [activeSourceId]);

  return (
    <section className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-lg">
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-5">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
            <ScanLine size={19} />
          </div>
          <div>
            <div className="font-semibold text-white">Live Target View</div>
            <div className="mt-0.5 text-xs text-[#687487]">{targetName}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#A9B4C3]">
          <span className="inline-flex items-center gap-1.5">
            <MousePointer2 size={14} />
            {cursor.x}, {cursor.y}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Crosshair size={14} />
            {region.x}, {region.y}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Expand size={14} />
            {region.width} x {region.height}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 p-5">
        <div className="region-grid relative h-full overflow-hidden rounded-lg border border-white/10 bg-[#05080D] shadow-inner shadow-black/50">
          {livePreview ? (
            <img src={livePreview} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(88,191,255,0.08),transparent_42%)]" />
          )}

          <div className="absolute inset-0 bg-[#05080D]/20" />
          <div className="absolute left-1/2 top-1/2 aspect-[1.58] w-[68%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border border-cyan-300/30 bg-[#08111D]/42 shadow-[0_0_48px_rgba(88,191,255,0.12)]">
            <video ref={videoRef} muted playsInline className="hidden" />
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover opacity-90" />
            <CanvasOverlay region={region} drawingPlan={drawingPlan} />
            <div className="absolute left-3 top-3 rounded-md border border-white/10 bg-black/45 px-2.5 py-1 text-xs font-semibold text-cyan-100">
              Active Drawing Box
            </div>
          </div>

          <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg border border-white/10 bg-[#05080D]/80 px-3 py-2 text-xs text-[#A9B4C3]">
            <span className="h-2 w-2 rounded-full bg-[#6CFF8D] shadow-[0_0_12px_rgba(108,255,141,0.7)]" />
            Fit preview
          </div>
        </div>
      </div>
    </section>
  );
}
