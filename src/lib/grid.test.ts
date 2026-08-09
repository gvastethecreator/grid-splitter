import { describe, expect, it } from "vite-plus/test";

import {
  buildManualGrid,
  calculateReductionPercentage,
  clamp,
  getAssetCount,
  getScaledDimensions,
} from "@/lib/grid";

describe("grid helpers", () => {
  it("creates a full manual grid preserving the last column and row remainder", () => {
    const cells = buildManualGrid(100, 80, 3, 3);

    expect(cells).toHaveLength(9);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 33, h: 26 });
    expect(cells[8]).toEqual({ x: 66, y: 52, w: 34, h: 28 });
  });

  it("clamps rows/cols to at least 1 in buildManualGrid", () => {
    const cells = buildManualGrid(100, 100, 0, 0);
    expect(cells).toHaveLength(1);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 100, h: 100 });
  });

  it("scales using the longest side as reference", () => {
    expect(getScaledDimensions(300, 150, 60)).toEqual({ width: 60, height: 30 });
    expect(getScaledDimensions(150, 300, 60)).toEqual({ width: 30, height: 60 });
  });

  it("returns minimum dimensions for invalid inputs", () => {
    expect(getScaledDimensions(0, 100, 60)).toEqual({ width: 1, height: 1 });
    expect(getScaledDimensions(100, -5, 60)).toEqual({ width: 1, height: 1 });
    expect(getScaledDimensions(100, 100, 0)).toEqual({ width: 1, height: 1 });
  });

  it("returns equal dimensions for a square image", () => {
    expect(getScaledDimensions(200, 200, 64)).toEqual({ width: 64, height: 64 });
  });

  it("computes reduction percentage", () => {
    expect(calculateReductionPercentage(100, 100, 75, 75)).toBe(44);
  });

  it("returns 0 reduction for invalid or no-change cases", () => {
    expect(calculateReductionPercentage(0, 100, 50, 50)).toBe(0);
    expect(calculateReductionPercentage(100, 100, 100, 100)).toBe(0);
    expect(calculateReductionPercentage(50, 50, 100, 100)).toBe(0);
  });

  it("computes asset counts from rows and columns", () => {
    expect(getAssetCount(4, 5)).toBe(20);
  });

  it("clamps value within min/max bounds", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(20, 0, 10)).toBe(10);
  });
});
