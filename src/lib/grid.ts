import type { GridCell } from "@/types";

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const getAssetCount = (rows: number, cols: number): number => rows * cols;

export const buildManualGrid = (
  totalWidth: number,
  totalHeight: number,
  rows: number,
  cols: number,
): GridCell[] => {
  const safeRows = Math.max(1, rows);
  const safeCols = Math.max(1, cols);
  const cellWidth = Math.floor(totalWidth / safeCols);
  const cellHeight = Math.floor(totalHeight / safeRows);
  const cells: GridCell[] = [];

  for (let row = 0; row < safeRows; row += 1) {
    for (let col = 0; col < safeCols; col += 1) {
      cells.push({
        x: col * cellWidth,
        y: row * cellHeight,
        w: col === safeCols - 1 ? totalWidth - col * cellWidth : cellWidth,
        h: row === safeRows - 1 ? totalHeight - row * cellHeight : cellHeight,
      });
    }
  }

  return cells;
};

export const getScaledDimensions = (
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } => {
  if (width <= 0 || height <= 0 || maxSide <= 0) {
    return { width: 1, height: 1 };
  }

  if (width >= height) {
    return {
      width: maxSide,
      height: Math.max(1, Math.round(height * (maxSide / width))),
    };
  }

  return {
    width: Math.max(1, Math.round(width * (maxSide / height))),
    height: maxSide,
  };
};

export const calculateReductionPercentage = (
  originalWidth: number,
  originalHeight: number,
  finalWidth: number,
  finalHeight: number,
): number => {
  const originalArea = originalWidth * originalHeight;
  const finalArea = finalWidth * finalHeight;

  if (originalArea <= 0 || finalArea >= originalArea) {
    return 0;
  }

  return Math.round((1 - finalArea / originalArea) * 100);
};
