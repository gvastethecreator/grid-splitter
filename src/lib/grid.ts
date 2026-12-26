import type { Alignment } from "@/types";
export const offsetY = (height: number, h: number, align: Alignment) =>
  align === "bottom" ? height - h : align === "top" ? 0 : Math.round((height - h) / 2);
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const getAssetCount = (rows: number, cols: number): number => rows * cols;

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
