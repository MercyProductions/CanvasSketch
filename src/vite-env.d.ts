/// <reference types="vite/client" />

interface AegisWindowApi {
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
}

interface AegisScreenSource {
  appIcon: string;
  displayBounds: AegisRegion | null;
  id: string;
  name: string;
  displayId: string;
  thumbnail: string;
}

interface AegisImageLoadResult {
  dataUrl: string;
  mimeType: string;
  byteLength: number;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
  name: string;
  sourceUrl?: string;
  title?: string;
  altText?: string;
}

interface AegisRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AegisApi {
  getScreenSources: (options?: { thumbnailSize?: { width: number; height: number } }) => Promise<AegisScreenSource[]>;
  getCursorPosition: () => Promise<{ x: number; y: number }>;
  loadImageUrl: (url: string) => Promise<AegisImageLoadResult>;
  startDrawing: (payload: unknown) => Promise<{ accepted: boolean }>;
  pauseDrawing: () => Promise<{ accepted: boolean }>;
  resumeDrawing: () => Promise<{ accepted: boolean }>;
  stopDrawing: () => Promise<{ accepted: boolean }>;
  onDrawingProgress: (callback: (payload: unknown) => void) => () => void;
  selectRegion: () => Promise<AegisRegion | null>;
  finishRegionSelection: (region: AegisRegion) => Promise<void>;
  cancelRegionSelection: () => Promise<void>;
}

interface Window {
  aegisWindow?: AegisWindowApi;
  aegisApi?: AegisApi;
}
