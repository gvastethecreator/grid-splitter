/**
 * Tests de regresión visual usando fixtures PNG sintéticos.
 *
 * Estos tests validan la lógica de utilidades sobre datos de imagen reales
 * (cargados como File), sin depender de APIs de browser como OffscreenCanvas.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getAssetCount } from "@/lib/grid";
import { buildManualGrid } from "sprite-detect";
import { validateImageFile } from "@/lib/files";
import { createSliceFileName } from "@/lib/download";

const fixturesDir = join(__dirname, "..", "fixtures");

const loadFixture = (name: string): File => {
  const buffer = readFileSync(join(fixturesDir, name));
  return new File([buffer], name, { type: "image/png" });
};

describe("regression: fixtures como archivos válidos", () => {
  const fixtureNames = [
    "grid_3x3_green_bg.png",
    "grid_2x4_transparent.png",
    "pixel_art_16x16.png",
    "single_asset.png",
  ];

  for (const name of fixtureNames) {
    it(`acepta ${name} como imagen válida`, () => {
      const file = loadFixture(name);
      const result = validateImageFile(file);
      expect(result.valid).toBe(true);
    });
  }
});

describe("regression: grid manual sobre dimensiones de fixtures", () => {
  it("genera 9 celdas para una grilla 3×3 sobre 96×96", () => {
    const cells = buildManualGrid(96, 96, 3, 3);
    expect(cells).toHaveLength(9);

    // Cada celda interna es 32×32
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 32, h: 32 });
    // La última celda cubre el remanente
    expect(cells[8]).toEqual({ x: 64, y: 64, w: 32, h: 32 });
  });

  it("genera 8 celdas para una grilla 2×4 sobre 64×128", () => {
    const cells = buildManualGrid(64, 128, 4, 2);
    expect(cells).toHaveLength(8);

    expect(cells[0]).toEqual({ x: 0, y: 0, w: 32, h: 32 });
    expect(cells[7]).toEqual({ x: 32, y: 96, w: 32, h: 32 });
  });

  it("produce 1 celda para una imagen sin grilla", () => {
    const cells = buildManualGrid(32, 32, 1, 1);
    expect(cells).toHaveLength(1);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 32, h: 32 });
  });
});

describe("regression: nombres de archivo estables para cada fixture", () => {
  it("genera nombres secuenciales para un batch de 9 assets", () => {
    const count = getAssetCount(3, 3);
    expect(count).toBe(9);

    const names = Array.from({ length: count }, (_, i) => createSliceFileName(i));
    expect(names[0]).toBe("slice_01.png");
    expect(names[8]).toBe("slice_09.png");
  });
});
