import type { DrawingProfile, QuickDrawPreset, QuickDrawPresetKey, RegionPreset } from "../types/canvas";

export const quickDrawPresets: Record<QuickDrawPresetKey, QuickDrawPreset> = {
  fast: {
    key: "fast",
    label: "Fast",
    pointSpacing: 10,
    smoothing: 66,
    speed: 92,
    contourDetail: 36,
    skippedSmallDetails: 48
  },
  balanced: {
    key: "balanced",
    label: "Balanced",
    pointSpacing: 5,
    smoothing: 48,
    speed: 68,
    contourDetail: 62,
    skippedSmallDetails: 18
  },
  clean: {
    key: "clean",
    label: "Clean",
    pointSpacing: 4,
    smoothing: 64,
    speed: 56,
    contourDetail: 78,
    skippedSmallDetails: 10
  }
};

export const regionPresets: RegionPreset[] = [
  {
    key: "browserGame",
    label: "Browser game canvas",
    region: { x: 420, y: 260, width: 760, height: 480 }
  },
  {
    key: "microsoftPaint",
    label: "Microsoft Paint",
    region: { x: 260, y: 190, width: 980, height: 650 }
  },
  {
    key: "customApp",
    label: "Custom app window",
    region: { x: 360, y: 220, width: 840, height: 540 }
  }
];

export const drawingProfiles: DrawingProfile[] = [
  {
    key: "scribbleGames",
    label: "Scribble games",
    target: "Browser game canvas",
    region: { x: 420, y: 260, width: 760, height: 480 },
    speed: 92,
    simplification: "fast",
    detection: { sensitivity: 72, minimumDrawableSize: 20, outlineOnly: true, alphaThreshold: 18 },
    stopHotkey: "F8",
    timeBudgetKey: "30s",
    timeBudgetMs: 30000
  },
  {
    key: "microsoftPaint",
    label: "Microsoft Paint",
    target: "Paint canvas",
    region: { x: 260, y: 190, width: 980, height: 650 },
    speed: 64,
    simplification: "clean",
    detection: { sensitivity: 62, minimumDrawableSize: 10, outlineOnly: true, alphaThreshold: 12 },
    stopHotkey: "F8",
    timeBudgetKey: "60s",
    timeBudgetMs: 60000
  },
  {
    key: "browserCanvas",
    label: "Browser canvas",
    target: "Manual browser canvas",
    region: { x: 360, y: 220, width: 840, height: 540 },
    speed: 78,
    simplification: "balanced",
    detection: { sensitivity: 66, minimumDrawableSize: 9, outlineOnly: true, alphaThreshold: 12 },
    stopHotkey: "F8",
    timeBudgetKey: "30s",
    timeBudgetMs: 30000
  },
  {
    key: "customRegion",
    label: "Custom region",
    target: "Saved custom region",
    region: { x: 360, y: 220, width: 840, height: 540 },
    speed: 68,
    simplification: "balanced",
    detection: { sensitivity: 66, minimumDrawableSize: 9, outlineOnly: true, alphaThreshold: 12 },
    stopHotkey: "F8",
    timeBudgetKey: "custom",
    timeBudgetMs: 45000
  },
  {
    key: "fullscreenDrawing",
    label: "Fullscreen drawing",
    target: "Fullscreen drawing surface",
    region: { x: 0, y: 0, width: 1280, height: 720 },
    speed: 86,
    simplification: "fast",
    detection: { sensitivity: 76, minimumDrawableSize: 32, outlineOnly: true, alphaThreshold: 22 },
    stopHotkey: "F8",
    timeBudgetKey: "15s",
    timeBudgetMs: 15000
  }
];

export function timeBudgetFromKey(key: string, customMs: number) {
  if (key === "15s") {
    return 15000;
  }

  if (key === "30s") {
    return 30000;
  }

  if (key === "60s") {
    return 60000;
  }

  if (key === "custom") {
    return Math.max(5000, customMs);
  }

  return null;
}
