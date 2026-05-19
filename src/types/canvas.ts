import type { LucideIcon } from "lucide-react";

export type NavigationKey = "canvas" | "profiles" | "recorder" | "history" | "settings";
export type EngineStatus = "running" | "paused" | "stopped";
export type DrawMode = "outline" | "full" | "sketch" | "simplified";
export type QuickDrawPresetKey = "fast" | "balanced" | "clean";
export type StrokeCategory = "main-outline" | "defining-feature" | "large-internal" | "small-detail";
export type TimeBudgetKey = "none" | "15s" | "30s" | "60s" | "custom";
export type RegionPresetKey = "browserGame" | "microsoftPaint" | "customApp";
export type DrawingProfileKey = "scribbleGames" | "microsoftPaint" | "browserCanvas" | "customRegion" | "fullscreenDrawing";
export type QueueSourceKind = "file" | "url" | "prompt" | "library";

export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  points: Point[];
  strength: number;
  priority?: number;
  category?: StrokeCategory;
}

export interface Profile {
  name: string;
  version: string;
  target: string;
}

export interface SourceImage {
  id: string;
  name: string;
  type: "file" | "url" | "prompt";
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  byteLength?: number;
  metadata?: {
    sourceUrl?: string;
    title?: string;
    altText?: string;
    prompt?: string;
  };
}

export interface DetectionSettings {
  sensitivity: number;
  minimumDrawableSize: number;
  outlineOnly: boolean;
  alphaThreshold: number;
}

export interface DrawingSettings {
  mode: DrawMode;
  quickPreset: QuickDrawPresetKey;
  pointSpacing: number;
  speed: number;
  delayBetweenPoints: number;
  smoothing: number;
  repeatCount: number;
  contourDetail: number;
  skippedSmallDetails: number;
  timeBudgetKey: TimeBudgetKey;
  timeBudgetMs: number | null;
  customTimeBudgetMs: number;
  practiceMode: boolean;
}

export interface SafetySettings {
  stopOnMouseMovement: boolean;
  stopOnFocusLoss: boolean;
  stopIfTargetWindowChanges: boolean;
  stopIfRegionInvalid: boolean;
  stopIfClickOutsideRegion: boolean;
  mouseMovementTolerance: number;
}

export interface QuickDrawPreset {
  key: QuickDrawPresetKey;
  label: string;
  pointSpacing: number;
  smoothing: number;
  speed: number;
  contourDetail: number;
  skippedSmallDetails: number;
}

export interface PngAnalysis {
  width: number;
  height: number;
  hasAlpha: boolean;
  transparentPixels: number;
  drawablePixels: number;
  transparentRatio: number;
  drawableRatio: number;
  edgePixels: number;
  bounds: Region | null;
  ignoredOverlayDataUrl: string;
  drawablePreviewDataUrl: string;
  edgePreviewDataUrl: string;
  alphaThreshold: number;
}

export interface RecognitionGuess {
  label: string;
  confidence: number;
}

export interface RecognitionResult {
  primary: RecognitionGuess;
  alternatives: RecognitionGuess[];
  traits: string[];
}

export interface DrawingPlan {
  mode: DrawMode;
  strokes: Stroke[];
  points: Point[];
  estimatedMs: number;
  originalEstimatedMs?: number;
  budgetMs?: number | null;
  omittedStrokes?: number;
  targetRegion: Region;
}

export interface DrawingProfile {
  key: DrawingProfileKey;
  label: string;
  target: string;
  region: Region;
  speed: number;
  simplification: QuickDrawPresetKey;
  detection: DetectionSettings;
  stopHotkey: string;
  timeBudgetKey: TimeBudgetKey;
  timeBudgetMs: number | null;
}

export interface PreDrawCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export interface DrawingQueueItem {
  id: string;
  label: string;
  kind: QueueSourceKind;
  sourceImage: SourceImage;
  templateStrokes: Stroke[] | null;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  label: string;
  kind: QueueSourceKind | "region" | "preset";
  detail: string;
  createdAt: number;
}

export interface RegionMemoryItem {
  id: string;
  label: string;
  region: Region;
  targetWindow: string;
  monitor: string;
  profileName: string;
  createdAt: number;
}

export interface DrawingProgress {
  status: "running" | "paused" | "stopped" | "completed" | "error";
  pointsDrawn: number;
  strokesCompleted: number;
  totalPoints: number;
  totalStrokes: number;
  runtimeMs: number;
  remainingMs: number;
  currentAction: string;
  error?: string;
}

export interface ScreenSource {
  appIcon: string;
  displayBounds: Region | null;
  id: string;
  name: string;
  displayId: string;
  thumbnail: string;
}

export interface RegionPreset {
  key: RegionPresetKey;
  label: string;
  region: Region;
}

export interface StatusTile {
  label: string;
  value: string;
  helper: string;
  tone: "blue" | "green" | "cyan" | "neutral";
  icon: LucideIcon;
}
