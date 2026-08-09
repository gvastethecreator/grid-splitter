export interface ProcessedImage {
  id: number;
  originalIndex: number;
  dataUrl: string;
  width: number;
  height: number;
  reductionPercentage: number;
}

export interface WorkerProcessedImage {
  id: number;
  originalIndex: number;
  blob: Blob;
  width: number;
  height: number;
  reductionPercentage: number;
}

interface DetectedLayout {
  rows: number;
  cols: number;
}

export interface ProcessResult {
  images: ProcessedImage[];
  detectedLayout?: DetectedLayout;
}

export interface WorkerProcessResult {
  images: WorkerProcessedImage[];
  detectedLayout?: DetectedLayout;
}

export enum ProcessingStatus {
  IDLE = "IDLE",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  ERROR = "ERROR",
}

export interface SplitOptions {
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
