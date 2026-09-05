import type { SplitOptions } from "@/types";

export const DEFAULT_ROWS = 3;
export const DEFAULT_COLS = 3;
export const DEFAULT_BG_COLOR = "#00ff00";
export const PROCESS_DEBOUNCE_MS = 140;

export const createDefaultSplitOptions = (overrides: Partial<SplitOptions> = {}): SplitOptions => ({
  autoDetect: true,
  bgRemoveColor: DEFAULT_BG_COLOR,
  bgRemoveEnabled: false,
  bgRemoveSmoothness: 15,
  bgRemoveSpill: 20,
  bgRemoveTolerance: 25,
  cols: DEFAULT_COLS,
  padding: 0,
  pixelSnappingColors: 16,
  pixelSnappingEnabled: false,
  pixelSnappingPalette: undefined,
  pixelSnappingQuantize: true,
  pixelSnappingSize: 64,
  rows: DEFAULT_ROWS,
  threshold: 30,
  ...overrides,
});

export const shouldSkipAutoDetectFollowUp = (autoDetect: boolean): boolean => autoDetect;
