import { describe, expect, it } from "vitest";

import { applyChromaKey } from "@/lib/chromaKey";
import type { PixelBuffer } from "@/lib/pixels";

const bufferFrom = (pixels: number[], width: number, height: number): PixelBuffer => ({
  data: new Uint8ClampedArray(pixels),
  width,
  height,
});

describe("applyChromaKey", () => {
  it("removes a matching green pixel and keeps a distant red pixel", () => {
    const buffer = bufferFrom([0, 255, 0, 255, 255, 0, 0, 255], 2, 1);

    applyChromaKey(buffer, "#00ff00", 25, 0, 0);

    expect(buffer.data[3]).toBe(0);
    expect(buffer.data[4]).toBe(255);
    expect(buffer.data[7]).toBe(255);
  });

  it("leaves fully transparent pixels unchanged", () => {
    const buffer = bufferFrom([0, 255, 0, 0], 1, 1);

    applyChromaKey(buffer, "#00ff00", 100, 0, 0);

    expect([...buffer.data]).toEqual([0, 255, 0, 0]);
  });
});
