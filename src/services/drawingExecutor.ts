import type { DrawingPlan, DrawingProgress, DrawingSettings, SafetySettings } from "../types/canvas";

export async function startNativeDrawing(
  plan: DrawingPlan,
  settings: DrawingSettings,
  safety: SafetySettings
) {
  if (!window.aegisApi) {
    throw new Error("Native drawing is available only inside the desktop app.");
  }

  return window.aegisApi.startDrawing({ plan, settings, safety });
}

export async function pauseNativeDrawing() {
  return window.aegisApi?.pauseDrawing();
}

export async function resumeNativeDrawing() {
  return window.aegisApi?.resumeDrawing();
}

export async function stopNativeDrawing() {
  return window.aegisApi?.stopDrawing();
}

export function subscribeDrawingProgress(callback: (progress: DrawingProgress) => void) {
  if (!window.aegisApi) {
    return () => undefined;
  }

  return window.aegisApi.onDrawingProgress((payload) => {
    if (!payload || typeof payload !== "object") {
      return;
    }

    callback(payload as DrawingProgress);
  });
}
