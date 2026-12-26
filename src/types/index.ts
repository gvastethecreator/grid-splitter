import type { GridCell, SpriteDetectOptions } from "sprite-detect";

export type { GridCell, SpriteDetectOptions };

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

export interface CutRect extends GridCell {
  id: number;
  shape?: number;
  speck?: boolean;
  keep?: boolean;
}
export type Alignment = "top" | "center" | "bottom";
export type Gaps = { x: number[]; y: number[] };
interface Layout {
  rects?: CutRect[];
  empty?: number[];
  gaps?: Record<number, Gaps>;
  flat?: string;
  notice?: string;
  mode?: "grid" | "dynamic";
}
export interface ProcessResult extends Layout {
  preview?: string;
  images: ProcessedImage[];
  /** Dynamic mode: stray fragments left out of `images`. */
  excludedStrays?: GridCell[];
  detectedLayout?: DetectedLayout;
}

export interface WorkerProcessResult extends Layout {
  preview?: Blob;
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

export interface SplitOptions {
  find?: "auto" | "grid" | "dynamic";
  rects?: CutRect[];
  sameSize?: { align: Alignment };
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

export interface ImageValidationResult {
  valid: boolean;
  reason?: string;
}
