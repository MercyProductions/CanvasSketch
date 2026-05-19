import type { ScreenSource } from "../types/canvas";

export async function getScreenSources(): Promise<ScreenSource[]> {
  if (!window.aegisApi) {
    return [];
  }

  return window.aegisApi.getScreenSources({ thumbnailSize: { width: 1120, height: 700 } });
}

export async function getCursorPosition() {
  if (!window.aegisApi) {
    return { x: 0, y: 0 };
  }

  return window.aegisApi.getCursorPosition();
}
