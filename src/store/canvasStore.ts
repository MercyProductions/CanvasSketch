import { create } from "zustand";
import { traceImageContours } from "../services/contourTracer";
import { createDrawingPlan, formatDuration } from "../services/drawEngine";
import { createLibrarySource, drawingLibrary } from "../services/drawingLibrary";
import { pauseNativeDrawing, resumeNativeDrawing, startNativeDrawing, stopNativeDrawing } from "../services/drawingExecutor";
import { drawingProfiles, quickDrawPresets, regionPresets, timeBudgetFromKey } from "../services/drawingPresets";
import { analyzeSource, loadImageFromUrl, readLocalImage } from "../services/imageProcessor";
import { defaultRegion, selectTargetRegion } from "../services/regionManager";
import { getCursorPosition, getScreenSources } from "../services/screenCapture";
import type {
  DetectionSettings,
  DrawingProgress,
  DrawingPlan,
  DrawingProfileKey,
  DrawingQueueItem,
  DrawingSettings,
  EngineStatus,
  HistoryItem,
  NavigationKey,
  PngAnalysis,
  Profile,
  QuickDrawPresetKey,
  RegionPresetKey,
  RecognitionResult,
  Region,
  RegionMemoryItem,
  SafetySettings,
  ScreenSource,
  SourceImage,
  Stroke,
  TimeBudgetKey
} from "../types/canvas";

interface CanvasState {
  activeNav: NavigationKey;
  activeProfile: Profile;
  activeDrawingProfileKey: DrawingProfileKey;
  engineStatus: EngineStatus;
  runtimeSeconds: number;
  pointsDrawn: number;
  strokesDrawn: number;
  region: Region;
  cursor: { x: number; y: number };
  screenSources: ScreenSource[];
  activeSourceId: string;
  livePreview: string;
  sourceUrl: string;
  promptText: string;
  templateStrokes: Stroke[] | null;
  sourceImage: SourceImage | null;
  drawingQueue: DrawingQueueItem[];
  selectedQueueId: string;
  recentHistory: HistoryItem[];
  recentRegions: RegionMemoryItem[];
  detectionSettings: DetectionSettings;
  drawingSettings: DrawingSettings;
  safetySettings: SafetySettings;
  analysis: PngAnalysis | null;
  recognition: RecognitionResult | null;
  drawingPlan: DrawingPlan | null;
  processingStatus: string;
  currentAction: string;
  estimatedRemainingMs: number;
  error: string | null;
  preDrawChecks: string[];
  libraryItems: Array<{ key: string; label: string; category?: string }>;
  setActiveNav: (nav: NavigationKey) => void;
  applyDrawingProfile: (profileKey: DrawingProfileKey) => Promise<void>;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  stop: () => Promise<void>;
  tickRuntime: () => void;
  setSourceUrl: (url: string) => void;
  setPromptText: (prompt: string) => void;
  setActiveSourceId: (sourceId: string) => void;
  setRegion: (region: Region) => Promise<void>;
  nudgeRegion: (delta: Partial<Region>) => Promise<void>;
  applyRegionPreset: (key: RegionPresetKey) => Promise<void>;
  saveCurrentRegionPreset: () => void;
  selectRegion: () => Promise<void>;
  loadLocalImage: (file: File) => Promise<void>;
  loadUrlImage: () => Promise<void>;
  loadPromptDrawing: (prompt?: string) => Promise<void>;
  selectQueueItem: (queueId: string) => Promise<void>;
  clearQueue: () => void;
  refreshScreenSources: () => Promise<void>;
  refreshCursor: () => Promise<void>;
  updateDetectionSetting: <K extends keyof DetectionSettings>(key: K, value: DetectionSettings[K]) => Promise<void>;
  updateDrawingSetting: <K extends keyof DrawingSettings>(key: K, value: DrawingSettings[K]) => Promise<void>;
  applyQuickPreset: (preset: QuickDrawPresetKey) => Promise<void>;
  setTimeBudget: (key: TimeBudgetKey, customMs?: number) => Promise<void>;
  makeItFaster: () => Promise<void>;
  makeItCleaner: () => Promise<void>;
  makeRegionLarger: () => Promise<void>;
  makeRegionSmaller: () => Promise<void>;
  reduceDetails: () => Promise<void>;
  toggleOutlineOnly: () => Promise<void>;
  updateSafetySetting: <K extends keyof SafetySettings>(key: K, value: SafetySettings[K]) => void;
  handleDrawingProgress: (progress: DrawingProgress) => void;
  runPreDrawCheck: () => string[];
  rebuildDrawingPlan: () => Promise<void>;
}

let practiceTimer: number | null = null;
let practiceStartedAt = 0;
let practicePausedAt: number | null = null;
let practicePausedMs = 0;

const activeProfile: Profile = {
  name: "Canvas Assist",
  version: "v1.0",
  target: "Manual browser region"
};

const initialDetectionSettings: DetectionSettings = {
  sensitivity: 66,
  minimumDrawableSize: 9,
  outlineOnly: true,
  alphaThreshold: 12
};

const initialDrawingSettings: DrawingSettings = {
  mode: "outline",
  quickPreset: "balanced",
  pointSpacing: quickDrawPresets.balanced.pointSpacing,
  speed: quickDrawPresets.balanced.speed,
  delayBetweenPoints: 2,
  smoothing: quickDrawPresets.balanced.smoothing,
  repeatCount: 1,
  contourDetail: quickDrawPresets.balanced.contourDetail,
  skippedSmallDetails: quickDrawPresets.balanced.skippedSmallDetails,
  timeBudgetKey: "none",
  timeBudgetMs: null,
  customTimeBudgetMs: 45000,
  practiceMode: false
};

const initialSafetySettings: SafetySettings = {
  stopOnMouseMovement: true,
  stopOnFocusLoss: true,
  stopIfTargetWindowChanges: true,
  stopIfRegionInvalid: true,
  stopIfClickOutsideRegion: true,
  mouseMovementTolerance: 18
};

function loadCustomRegionPreset() {
  try {
    const raw = window.localStorage.getItem("aegis-canvas-region-customApp");
    return raw ? normalizeRegion(JSON.parse(raw) as Region) : null;
  } catch {
    return null;
  }
}

function runtimeLabel(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function normalizeRegion(region: Region): Region {
  return {
    x: Math.round(region.x),
    y: Math.round(region.y),
    width: Math.max(24, Math.round(region.width)),
    height: Math.max(24, Math.round(region.height))
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Recent history is helpful, not critical.
  }
}

function readMerged<T extends object>(key: string, fallback: T): T {
  return {
    ...fallback,
    ...readJson<Partial<T>>(key, {})
  };
}

function writeSettingsSnapshot(state: Pick<CanvasState, "detectionSettings" | "drawingSettings" | "safetySettings" | "activeDrawingProfileKey">) {
  writeJson("aegis-canvas-detection-settings", state.detectionSettings);
  writeJson("aegis-canvas-drawing-settings", state.drawingSettings);
  writeJson("aegis-canvas-safety-settings", state.safetySettings);
  writeJson("aegis-canvas-active-profile", state.activeDrawingProfileKey);
}

function compactHistory(items: HistoryItem[]) {
  const seen = new Set<string>();
  return items
    .filter((item) => {
      const key = `${item.kind}:${item.detail}:${item.label}`;
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, 10);
}

function queueItemFromSource(sourceImage: SourceImage, templateStrokes: Stroke[] | null): DrawingQueueItem {
  return {
    id: `queue-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    label: sourceImage.name,
    kind: sourceImage.type === "prompt" ? "prompt" : sourceImage.type,
    sourceImage,
    templateStrokes,
    createdAt: Date.now()
  };
}

function historyFromSource(sourceImage: SourceImage): HistoryItem {
  const detail =
    sourceImage.type === "url"
      ? sourceImage.metadata?.sourceUrl || sourceImage.name
      : sourceImage.type === "prompt"
        ? sourceImage.metadata?.prompt || sourceImage.name
        : `${sourceImage.width} x ${sourceImage.height}`;

  return {
    id: `history-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    label: sourceImage.name,
    kind: sourceImage.type === "prompt" ? "prompt" : sourceImage.type,
    detail,
    createdAt: Date.now()
  };
}

function historyFromPreset(presetKey: QuickDrawPresetKey): HistoryItem {
  const preset = quickDrawPresets[presetKey];
  return {
    id: `history-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    label: preset.label,
    kind: "preset",
    detail: preset.key,
    createdAt: Date.now()
  };
}

function regionMemory(region: Region, profileName: string, targetWindow: string): RegionMemoryItem {
  return {
    id: `region-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    label: `${profileName} ${region.width}x${region.height}`,
    region,
    targetWindow,
    monitor: "Primary",
    profileName,
    createdAt: Date.now()
  };
}

function isValidRegion(region: Region) {
  return Number.isFinite(region.x) && Number.isFinite(region.y) && region.width >= 24 && region.height >= 24;
}

function clearPracticeTimer() {
  if (practiceTimer !== null) {
    window.clearInterval(practiceTimer);
    practiceTimer = null;
  }
}

function scaleRegion(region: Region, factor: number) {
  const width = Math.max(24, region.width * factor);
  const height = Math.max(24, region.height * factor);
  const centerX = region.x + region.width / 2;
  const centerY = region.y + region.height / 2;

  return normalizeRegion({
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height
  });
}

function clampRegionToBounds(region: Region, bounds: Region | null | undefined) {
  if (!bounds) {
    return region;
  }

  const width = Math.min(region.width, bounds.width);
  const height = Math.min(region.height, bounds.height);
  return normalizeRegion({
    x: Math.min(Math.max(region.x, bounds.x), bounds.x + bounds.width - width),
    y: Math.min(Math.max(region.y, bounds.y), bounds.y + bounds.height - height),
    width,
    height
  });
}

function regionInsideBounds(region: Region, bounds: Region) {
  return (
    region.x >= bounds.x &&
    region.y >= bounds.y &&
    region.x + region.width <= bounds.x + bounds.width &&
    region.y + region.height <= bounds.y + bounds.height
  );
}

function yieldToUi() {
  return new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  activeNav: "canvas",
  activeProfile,
  activeDrawingProfileKey: readJson<DrawingProfileKey>("aegis-canvas-active-profile", "browserCanvas"),
  engineStatus: "stopped",
  runtimeSeconds: 0,
  pointsDrawn: 0,
  strokesDrawn: 0,
  region: defaultRegion,
  cursor: { x: 0, y: 0 },
  screenSources: [],
  activeSourceId: "",
  livePreview: "",
  sourceUrl: "",
  promptText: "",
  templateStrokes: null,
  sourceImage: null,
  drawingQueue: [],
  selectedQueueId: "",
  recentHistory: readJson<HistoryItem[]>("aegis-canvas-history", []),
  recentRegions: readJson<RegionMemoryItem[]>("aegis-canvas-regions", []),
  detectionSettings: readMerged<DetectionSettings>("aegis-canvas-detection-settings", initialDetectionSettings),
  drawingSettings: readMerged<DrawingSettings>("aegis-canvas-drawing-settings", initialDrawingSettings),
  safetySettings: readMerged<SafetySettings>("aegis-canvas-safety-settings", initialSafetySettings),
  analysis: null,
  recognition: null,
  drawingPlan: null,
  processingStatus: "Ready",
  currentAction: "Ready",
  estimatedRemainingMs: 0,
  error: null,
  preDrawChecks: [],
  libraryItems: drawingLibrary,

  setActiveNav: (nav) => set({ activeNav: nav }),

  applyDrawingProfile: async (profileKey) => {
    const profile = drawingProfiles.find((item) => item.key === profileKey);
    if (!profile) {
      return;
    }

    const preset = quickDrawPresets[profile.simplification];
    const region = profile.key === "customRegion" ? loadCustomRegionPreset() || profile.region : profile.region;
    set((state) => ({
      activeDrawingProfileKey: profile.key,
      activeProfile: { ...state.activeProfile, name: profile.label, target: profile.target },
      region: normalizeRegion(region),
      detectionSettings: profile.detection,
      drawingSettings: {
        ...state.drawingSettings,
        quickPreset: profile.simplification,
        pointSpacing: preset.pointSpacing,
        smoothing: preset.smoothing,
        speed: profile.speed,
        contourDetail: preset.contourDetail,
        skippedSmallDetails: preset.skippedSmallDetails,
        timeBudgetKey: profile.timeBudgetKey,
        timeBudgetMs: profile.timeBudgetMs
      },
      currentAction: profile.label,
      processingStatus: "Profile applied"
    }));

    writeSettingsSnapshot(get());
    await get().rebuildDrawingPlan();
  },

  start: async () => {
    const { drawingPlan, drawingSettings, safetySettings, engineStatus } = get();

    if (engineStatus === "paused") {
      if (practiceTimer !== null) {
        if (practicePausedAt !== null) {
          practicePausedMs += Date.now() - practicePausedAt;
          practicePausedAt = null;
        }

        set({ engineStatus: "running", currentAction: "Resuming practice", processingStatus: "Practice" });
        return;
      }

      await resumeNativeDrawing();
      set({ engineStatus: "running", currentAction: "Resuming", processingStatus: "Drawing" });
      return;
    }

    const checkFailures = get().runPreDrawCheck();
    if (checkFailures.length) {
      set({
        error: checkFailures[0],
        preDrawChecks: checkFailures,
        processingStatus: "Check failed",
        currentAction: "Pre-draw check"
      });
      return;
    }

    const readyPlan = get().drawingPlan;
    if (!readyPlan) {
      set({ error: "No drawing plan is available.", processingStatus: "Check failed", currentAction: "Pre-draw check" });
      return;
    }

    try {
      set({
        engineStatus: "running",
        runtimeSeconds: 0,
        pointsDrawn: 0,
        strokesDrawn: 0,
        estimatedRemainingMs: readyPlan.estimatedMs,
        currentAction: "Starting",
        processingStatus: "Drawing",
        error: null
      });

      if (drawingSettings.practiceMode) {
        const totalPoints = Math.max(1, readyPlan.points.length);
        const totalStrokes = Math.max(1, readyPlan.strokes.length);
        const targetMs = Math.max(750, readyPlan.estimatedMs);

        clearPracticeTimer();
        practiceStartedAt = Date.now();
        practicePausedAt = null;
        practicePausedMs = 0;

        practiceTimer = window.setInterval(() => {
          const state = get();
          if (state.engineStatus === "stopped") {
            clearPracticeTimer();
            return;
          }

          if (state.engineStatus === "paused") {
            if (practicePausedAt === null) {
              practicePausedAt = Date.now();
            }

            return;
          }

          if (practicePausedAt !== null) {
            practicePausedMs += Date.now() - practicePausedAt;
            practicePausedAt = null;
          }

          const elapsed = Math.max(0, Date.now() - practiceStartedAt - practicePausedMs);
          const progress = Math.min(1, elapsed / targetMs);
          const pointsDrawn = Math.min(totalPoints, Math.floor(totalPoints * progress));
          const strokesDrawn = Math.min(totalStrokes, Math.floor(totalStrokes * progress));
          const remainingMs = Math.max(0, targetMs - elapsed);

          set({
            runtimeSeconds: Math.floor(elapsed / 1000),
            pointsDrawn,
            strokesDrawn,
            estimatedRemainingMs: remainingMs,
            currentAction: progress >= 1 ? "Practice complete" : "Practice preview",
            processingStatus: progress >= 1 ? "Practice complete" : "Practice"
          });

          if (progress >= 1) {
            clearPracticeTimer();
            set({
              engineStatus: "stopped",
              pointsDrawn: totalPoints,
              strokesDrawn: totalStrokes,
              estimatedRemainingMs: 0,
              currentAction: "Practice complete",
              processingStatus: "Ready"
            });
          }
        }, 80);

        return;
      }

      await startNativeDrawing(readyPlan, drawingSettings, safetySettings);
    } catch (error) {
      set({
        engineStatus: "stopped",
        processingStatus: "Ready",
        currentAction: "Start failed",
        error: error instanceof Error ? error.message : "Unable to start drawing."
      });
    }
  },

  pause: async () => {
    if (practiceTimer !== null) {
      set({ engineStatus: "paused", processingStatus: "Paused", currentAction: "Practice paused" });
      return;
    }

    await pauseNativeDrawing();
    set({ engineStatus: "paused", processingStatus: "Paused", currentAction: "Paused" });
  },

  stop: async () => {
    if (practiceTimer !== null) {
      clearPracticeTimer();
      set({ engineStatus: "stopped", processingStatus: "Ready", currentAction: "Practice stopped" });
      return;
    }

    await stopNativeDrawing();
    set({ engineStatus: "stopped", processingStatus: "Ready", currentAction: "Stopped" });
  },

  tickRuntime: () =>
    set((state) => {
      if (state.engineStatus !== "running") {
        return {};
      }

      return {
        runtimeSeconds: state.runtimeSeconds + 1,
        estimatedRemainingMs: Math.max(0, state.estimatedRemainingMs - 1000)
      };
    }),

  setSourceUrl: (url) => set({ sourceUrl: url }),
  setPromptText: (prompt) => set({ promptText: prompt }),

  setActiveSourceId: (sourceId) =>
    set((state) => ({
      activeSourceId: sourceId,
      livePreview: state.screenSources.find((source) => source.id === sourceId)?.thumbnail || state.livePreview
    })),

  setRegion: async (region) => {
    set((state) => {
      const normalized = clampRegionToBounds(
        normalizeRegion(region),
        state.screenSources.find((source) => source.id === state.activeSourceId)?.displayBounds
      );
      const nextRegions = [
        regionMemory(
          normalized,
          state.activeProfile.name,
          state.screenSources.find((source) => source.id === state.activeSourceId)?.name || "Manual region"
        ),
        ...state.recentRegions
      ].slice(0, 8);
      writeJson("aegis-canvas-regions", nextRegions);

      return {
        region: normalized,
        recentRegions: nextRegions,
        processingStatus: "Region updated",
        currentAction: "Region updated"
      };
    });
    await get().rebuildDrawingPlan();
  },

  nudgeRegion: async (delta) => {
    const region = get().region;
    await get().setRegion({
      x: region.x + (delta.x ?? 0),
      y: region.y + (delta.y ?? 0),
      width: region.width + (delta.width ?? 0),
      height: region.height + (delta.height ?? 0)
    });
  },

  applyRegionPreset: async (key) => {
    const custom = key === "customApp" ? loadCustomRegionPreset() : null;
    const preset = regionPresets.find((item) => item.key === key);
    if (!preset && !custom) {
      return;
    }

    await get().setRegion(custom || preset!.region);
  },

  saveCurrentRegionPreset: () => {
    window.localStorage.setItem("aegis-canvas-region-customApp", JSON.stringify(get().region));
    const regionItem = regionMemory(get().region, get().activeProfile.name, "Custom app window");
    set((state) => {
      const nextRegions = [regionItem, ...state.recentRegions].slice(0, 8);
      writeJson("aegis-canvas-regions", nextRegions);
      return { recentRegions: nextRegions, currentAction: "Custom region saved", processingStatus: "Region saved" };
    });
  },

  selectRegion: async () => {
    set({ processingStatus: "Selecting region", error: null });
    const region = await selectTargetRegion();
    if (!region) {
      set({ processingStatus: "Ready" });
      return;
    }

    await get().setRegion(region);
    set({ processingStatus: "Region locked", currentAction: "Region locked" });
  },

  loadLocalImage: async (file) => {
    set({ processingStatus: "Loading image", error: null });

    try {
      const sourceImage = await readLocalImage(file);
      const queueItem = queueItemFromSource(sourceImage, null);
      set((state) => {
        const nextHistory = compactHistory([historyFromSource(sourceImage), ...state.recentHistory]);
        writeJson("aegis-canvas-history", nextHistory);
        return {
          sourceImage,
          templateStrokes: null,
          drawingQueue: [queueItem, ...state.drawingQueue].slice(0, 8),
          selectedQueueId: queueItem.id,
          recentHistory: nextHistory,
          pointsDrawn: 0,
          strokesDrawn: 0,
          processingStatus: "Analyzing image"
        };
      });
      await get().rebuildDrawingPlan();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to load local image.",
        processingStatus: "Ready"
      });
    }
  },

  loadUrlImage: async () => {
    const url = get().sourceUrl.trim();
    if (!url) {
      set({ error: "Enter an image URL first." });
      return;
    }

    set({ processingStatus: "Loading URL", error: null });

    try {
      const sourceImage = await loadImageFromUrl(url);
      const queueItem = queueItemFromSource(sourceImage, null);
      set((state) => {
        const nextHistory = compactHistory([historyFromSource(sourceImage), ...state.recentHistory]);
        writeJson("aegis-canvas-history", nextHistory);
        return {
          sourceImage,
          templateStrokes: null,
          drawingQueue: [queueItem, ...state.drawingQueue].slice(0, 8),
          selectedQueueId: queueItem.id,
          recentHistory: nextHistory,
          pointsDrawn: 0,
          strokesDrawn: 0,
          processingStatus: "Analyzing image"
        };
      });
      await get().rebuildDrawingPlan();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to load image URL.",
        processingStatus: "Ready"
      });
    }
  },

  loadPromptDrawing: async (prompt) => {
    const promptText = (prompt ?? get().promptText).trim();
    if (!promptText) {
      set({ error: "Type a quick drawing prompt first." });
      return;
    }

    const result = createLibrarySource(promptText);
    if (!result) {
      set({ error: "No matching quick drawing found yet.", currentAction: "Prompt not matched" });
      return;
    }

    const queueItem = queueItemFromSource(result.sourceImage, result.strokes);
    set((state) => {
      const nextHistory = compactHistory([historyFromSource(result.sourceImage), ...state.recentHistory]);
      writeJson("aegis-canvas-history", nextHistory);
      return {
        promptText,
        sourceImage: result.sourceImage,
        templateStrokes: result.strokes,
        drawingQueue: [queueItem, ...state.drawingQueue].slice(0, 8),
        selectedQueueId: queueItem.id,
        recentHistory: nextHistory,
        pointsDrawn: 0,
        strokesDrawn: 0,
        processingStatus: "Planning prompt drawing",
        currentAction: "Prompt drawing ready",
        error: null
      };
    });
    await get().rebuildDrawingPlan();
  },

  selectQueueItem: async (queueId) => {
    const item = get().drawingQueue.find((queueItem) => queueItem.id === queueId);
    if (!item) {
      return;
    }

    set({
      selectedQueueId: item.id,
      sourceImage: item.sourceImage,
      templateStrokes: item.templateStrokes,
      pointsDrawn: 0,
      strokesDrawn: 0,
      currentAction: item.label,
      processingStatus: "Queue item selected",
      error: null
    });
    await get().rebuildDrawingPlan();
  },

  clearQueue: () => set({ drawingQueue: [], selectedQueueId: "", currentAction: "Queue cleared" }),

  refreshScreenSources: async () => {
    const previous = get();
    const sources = await getScreenSources();
    set((state) => {
      const activeSourceId = state.activeSourceId || sources[0]?.id || "";
      const activeSource = sources.find((source) => source.id === activeSourceId) || sources[0];

      return {
        screenSources: sources,
        activeSourceId,
        livePreview: activeSource?.thumbnail || state.livePreview
      };
    });

    if (
      previous.engineStatus === "running" &&
      previous.safetySettings.stopIfTargetWindowChanges &&
      previous.activeSourceId &&
      !sources.some((source) => source.id === previous.activeSourceId)
    ) {
      await get().stop();
      set({ error: "Stopped: target source disappeared.", currentAction: "Target source changed" });
    }
  },

  refreshCursor: async () => {
    const cursor = await getCursorPosition();
    set({ cursor });
  },

  updateDetectionSetting: async (key, value) => {
    set((state) => ({
      detectionSettings: {
        ...state.detectionSettings,
        [key]: value
      },
      processingStatus: "Analyzing image"
    }));

    await get().rebuildDrawingPlan();
  },

  updateDrawingSetting: async (key, value) => {
    set((state) => ({
      drawingSettings: {
        ...state.drawingSettings,
        [key]: value
      },
      processingStatus: key === "practiceMode" ? state.processingStatus : "Planning path"
    }));

    if (key === "practiceMode") {
      writeSettingsSnapshot(get());
      return;
    }

    await get().rebuildDrawingPlan();
  },

  applyQuickPreset: async (presetKey) => {
    const preset = quickDrawPresets[presetKey];
    set((state) => ({
      drawingSettings: {
        ...state.drawingSettings,
        quickPreset: presetKey,
        pointSpacing: preset.pointSpacing,
        smoothing: preset.smoothing,
        speed: preset.speed,
        contourDetail: preset.contourDetail,
        skippedSmallDetails: preset.skippedSmallDetails
      },
      detectionSettings: {
        ...state.detectionSettings,
        minimumDrawableSize: Math.max(1, Math.round(preset.skippedSmallDetails / 2))
      },
      recentHistory: compactHistory([historyFromPreset(presetKey), ...state.recentHistory]),
      processingStatus: "Applying preset",
      currentAction: preset.label
    }));

    writeJson("aegis-canvas-history", get().recentHistory);

    await get().rebuildDrawingPlan();
  },

  setTimeBudget: async (key, customMs) => {
    set((state) => {
      const customTimeBudgetMs = customMs ?? state.drawingSettings.customTimeBudgetMs;
      return {
        drawingSettings: {
          ...state.drawingSettings,
          timeBudgetKey: key,
          customTimeBudgetMs,
          timeBudgetMs: timeBudgetFromKey(key, customTimeBudgetMs)
        },
        processingStatus: "Fitting time budget",
        currentAction: "Budget fit"
      };
    });

    await get().rebuildDrawingPlan();
  },

  makeItFaster: async () => {
    set((state) => ({
      drawingSettings: {
        ...state.drawingSettings,
        mode: "outline",
        pointSpacing: Math.min(16, state.drawingSettings.pointSpacing + 2),
        smoothing: Math.min(100, state.drawingSettings.smoothing + 6),
        speed: Math.min(100, state.drawingSettings.speed + 10),
        contourDetail: Math.max(10, state.drawingSettings.contourDetail - 16),
        skippedSmallDetails: Math.min(80, state.drawingSettings.skippedSmallDetails + 14)
      },
      detectionSettings: {
        ...state.detectionSettings,
        minimumDrawableSize: Math.min(80, state.detectionSettings.minimumDrawableSize + 8),
        outlineOnly: true
      },
      processingStatus: "Making faster",
      currentAction: "Speed optimized"
    }));
    await get().rebuildDrawingPlan();
  },

  makeItCleaner: async () => {
    set((state) => ({
      drawingSettings: {
        ...state.drawingSettings,
        pointSpacing: Math.max(2, state.drawingSettings.pointSpacing - 1),
        smoothing: Math.min(100, state.drawingSettings.smoothing + 10),
        speed: Math.max(20, state.drawingSettings.speed - 6),
        contourDetail: Math.min(100, state.drawingSettings.contourDetail + 14),
        skippedSmallDetails: Math.max(0, state.drawingSettings.skippedSmallDetails - 12)
      },
      detectionSettings: {
        ...state.detectionSettings,
        minimumDrawableSize: Math.max(1, state.detectionSettings.minimumDrawableSize - 4)
      },
      processingStatus: "Making cleaner",
      currentAction: "Accuracy optimized"
    }));
    await get().rebuildDrawingPlan();
  },

  makeRegionLarger: async () => {
    set((state) => ({
      region: clampRegionToBounds(
        scaleRegion(state.region, 1.08),
        state.screenSources.find((source) => source.id === state.activeSourceId)?.displayBounds
      ),
      processingStatus: "Region resized",
      currentAction: "Larger region"
    }));
    await get().rebuildDrawingPlan();
  },

  makeRegionSmaller: async () => {
    set((state) => ({
      region: clampRegionToBounds(
        scaleRegion(state.region, 0.92),
        state.screenSources.find((source) => source.id === state.activeSourceId)?.displayBounds
      ),
      processingStatus: "Region resized",
      currentAction: "Smaller region"
    }));
    await get().rebuildDrawingPlan();
  },

  reduceDetails: async () => {
    set((state) => ({
      drawingSettings: {
        ...state.drawingSettings,
        pointSpacing: Math.min(16, state.drawingSettings.pointSpacing + 1),
        contourDetail: Math.max(10, state.drawingSettings.contourDetail - 12),
        skippedSmallDetails: Math.min(80, state.drawingSettings.skippedSmallDetails + 10)
      },
      detectionSettings: {
        ...state.detectionSettings,
        minimumDrawableSize: Math.min(80, state.detectionSettings.minimumDrawableSize + 6)
      },
      processingStatus: "Reducing detail",
      currentAction: "Detail reduced"
    }));
    await get().rebuildDrawingPlan();
  },

  toggleOutlineOnly: async () => {
    const outlineOnly = !get().detectionSettings.outlineOnly;
    set((state) => ({
      detectionSettings: {
        ...state.detectionSettings,
        outlineOnly
      },
      drawingSettings: {
        ...state.drawingSettings,
        mode: outlineOnly ? "outline" : state.drawingSettings.mode
      },
      processingStatus: "Updating outline",
      currentAction: outlineOnly ? "Outline only" : "Outline off"
    }));
    await get().rebuildDrawingPlan();
  },

  updateSafetySetting: (key, value) =>
    set((state) => {
      const nextState = {
        safetySettings: {
          ...state.safetySettings,
          [key]: value
        }
      };
      writeSettingsSnapshot({ ...state, safetySettings: nextState.safetySettings });
      return nextState;
    }),

  handleDrawingProgress: (progress) => {
    const stopped = progress.status === "completed" || progress.status === "stopped" || progress.status === "error";
    set({
      engineStatus: progress.status === "paused" ? "paused" : stopped ? "stopped" : "running",
      runtimeSeconds: Math.floor(progress.runtimeMs / 1000),
      pointsDrawn: progress.pointsDrawn,
      strokesDrawn: progress.strokesCompleted,
      estimatedRemainingMs: progress.remainingMs,
      currentAction: progress.currentAction,
      processingStatus:
        progress.status === "completed"
          ? "Complete"
          : progress.status === "error"
            ? "Stopped"
            : progress.status === "paused"
              ? "Paused"
              : "Drawing",
      error: progress.error || null
    });
  },

  runPreDrawCheck: () => {
    const { sourceImage, drawingPlan, region, drawingSettings, safetySettings, analysis, activeSourceId, screenSources } = get();
    const failures: string[] = [];
    const activeSource = screenSources.find((source) => source.id === activeSourceId);
    const supportedMimeTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/bmp", "image/svg+xml"]);

    if (!sourceImage) {
      failures.push("Source not loaded.");
    }

    if (sourceImage && !supportedMimeTypes.has(sourceImage.mimeType)) {
      failures.push("Unsupported image type.");
    }

    if (!isValidRegion(region)) {
      failures.push("Region is invalid.");
    }

    if (activeSourceId && screenSources.length && !activeSource) {
      failures.push("Target window is no longer visible.");
    }

    if (activeSource?.displayBounds && !regionInsideBounds(region, activeSource.displayBounds)) {
      failures.push("Region is outside the selected target.");
    }

    if (analysis && analysis.drawablePixels < 2) {
      failures.push("Transparent image has nothing drawable.");
    }

    if (!drawingPlan || drawingPlan.estimatedMs <= 0 || drawingPlan.points.length < 2) {
      failures.push("Estimated time is unavailable.");
    }

    if (drawingPlan && !drawingSettings.timeBudgetMs && drawingPlan.estimatedMs > 90000) {
      failures.push("Drawing time is too long. Choose Faster or a time budget.");
    }

    if (!drawingSettings.mode) {
      failures.push("Drawing mode is not selected.");
    }

    if (
      !safetySettings.stopOnMouseMovement &&
      !safetySettings.stopOnFocusLoss &&
      !safetySettings.stopIfTargetWindowChanges &&
      !safetySettings.stopIfRegionInvalid &&
      !safetySettings.stopIfClickOutsideRegion
    ) {
      failures.push("Enable at least one stop safety.");
    }

    set({ preDrawChecks: failures });
    return failures;
  },

  rebuildDrawingPlan: async () => {
    const { sourceImage, templateStrokes, detectionSettings, drawingSettings, region } = get();
    writeSettingsSnapshot(get());
    if (!sourceImage) {
      set({ processingStatus: "Ready" });
      return;
    }

    try {
      await yieldToUi();
      const { analysis, recognition } = await analyzeSource(sourceImage, detectionSettings);
      await yieldToUi();
      const trace = templateStrokes
        ? { strokes: templateStrokes, width: 100, height: 100 }
        : await traceImageContours(sourceImage.dataUrl, detectionSettings, drawingSettings.mode, {
            contourDetail: drawingSettings.contourDetail,
            skippedSmallDetails: drawingSettings.skippedSmallDetails
          });
      const drawingPlan = createDrawingPlan(trace.strokes, trace.width, trace.height, region, drawingSettings);

      set({
        analysis,
        recognition,
        drawingPlan,
        pointsDrawn: 0,
        strokesDrawn: 0,
        estimatedRemainingMs: drawingPlan.estimatedMs,
        currentAction: "Plan ready",
        processingStatus: `Ready - ${formatDuration(drawingPlan.estimatedMs)}`,
        error: null
      });
    } catch (error) {
      set({
        analysis: null,
        recognition: null,
        drawingPlan: null,
        error: error instanceof Error ? error.message : "Unable to process image.",
        currentAction: "Processing failed",
        processingStatus: "Ready"
      });
    }
  }
}));

export const selectRuntime = (state: CanvasState) => runtimeLabel(state.runtimeSeconds);
export const selectEstimatedTime = (state: CanvasState) =>
  state.estimatedRemainingMs ? formatDuration(state.estimatedRemainingMs) : state.drawingPlan ? formatDuration(state.drawingPlan.estimatedMs) : "0:00";
