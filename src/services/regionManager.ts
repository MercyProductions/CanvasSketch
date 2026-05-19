import type { Region } from "../types/canvas";

export const defaultRegion: Region = {
  x: 420,
  y: 260,
  width: 760,
  height: 480
};

export async function selectTargetRegion(): Promise<Region | null> {
  if (!window.aegisApi) {
    return defaultRegion;
  }

  return window.aegisApi.selectRegion();
}
