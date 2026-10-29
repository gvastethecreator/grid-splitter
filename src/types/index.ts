export interface ProcessedImage {
  id: number;
  originalIndex: number;
  dataUrl: string;
  width: number;
  height: number;
  reductionPercentage: number;
  sourceBounds?: GridCell;
}

export interface WorkerProcessedImage {
  id: number;
  originalIndex: number;
  blob: Blob;
  width: number;
  height: number;
  reductionPercentage: number;
  sourceBounds?: GridCell;
}

interface DetectedLayout {
  rows: number;
  cols: number;
}

export interface ProcessResult {
  images: ProcessedImage[];
  /** Dynamic mode: stray fragments left out of `images`. */
  excludedStrays?: GridCell[];
  detectedLayout?: DetectedLayout;
}

export interface WorkerProcessResult {
  images: WorkerProcessedImage[];
  excludedStrays?: GridCell[];
  detectedLayout?: DetectedLayout;
}

export enum ProcessingStatus {
  IDLE = "IDLE",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  ERROR = "ERROR",
}

export interface SpriteDetectOptions {
  /** Alpha at or above this value seeds a sprite (strong pixel). */
  alphaHigh: number;
  /** Alpha at or above this value may join a sprite through the halo (weak pixel). */
  alphaLow: number;
  /** Maximum distance in pixels a sprite grows through weak pixels. */
  haloRadius: number;
  /** Strong components smaller than this stay pending and merge into the nearest sprite. */
  minStrongPixels: number;
}

export interface SplitOptions {
  mode?: "grid" | "dynamic";
  /** Dynamic mode: expected sprite count, 0 finds every solid component. */
  spriteCount: number;
  /** Dynamic mode: cut far-away stray fragments as their own images instead of excluding them. */
  includeStrays: boolean;
  sprites: SpriteDetectOptions;
  autoDetect?: boolean;
  threshold: number;
  padding: number;
  rows: number;
  cols: number;
  bgRemoveEnabled: boolean;
  bgRemoveColor: string;
  bgRemoveTolerance: number;
  bgRemoveSmoothness: number;
  bgRemoveSpill: number;
  pixelSnappingEnabled: boolean;
  pixelSnappingSize: number;
  pixelSnappingQuantize: boolean;
  pixelSnappingColors: number;
  pixelSnappingPalette?: string[];
}

export interface MainMessage {
  requestId: number;
  imageBitmap: ImageBitmap;
  options: SplitOptions;
}

export type WorkerMessage =
  | { requestId: number; type: "SUCCESS"; payload: WorkerProcessResult }
  | { requestId: number; type: "ERROR"; payload: string };

export interface ToastMessage {
  id: number;
  type: "success" | "error" | "info" | "magic";
  message: string;
}

export interface PalettePreset {
  name: string;
  colors: string[];
}

export interface GridCell {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ImageValidationResult {
  valid: boolean;
  reason?: string;
}
