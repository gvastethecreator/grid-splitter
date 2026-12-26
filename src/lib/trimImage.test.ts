import { describe, expect, it } from "vitest";

import { findTrimBounds } from "@/lib/trimImage";

const solid = (width: number, height: number, rgba: [number, number, number, number]) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = rgba[0];
    data[index + 1] = rgba[1];
    data[index + 2] = rgba[2];
    data[index + 3] = rgba[3];
  }
  return { data, width, height };
};

describe("findTrimBounds", () => {
  it("returns null when the image matches the corner background", () => {
    const buffer = solid(4, 4, [0, 255, 0, 255]);
    expect(findTrimBounds(buffer, 30, 0)).toBeNull();
  });

  it("crops a solid border around a contrasting block", () => {
    const buffer = solid(6, 6, [0, 255, 0, 255]);
    for (let y = 2; y <= 3; y += 1) {
      for (let x = 2; x <= 3; x += 1) {
        const offset = (y * 6 + x) * 4;
        buffer.data[offset] = 255;
        buffer.data[offset + 1] = 0;
        buffer.data[offset + 2] = 0;
        buffer.data[offset + 3] = 255;
      }
    }

    const bounds = findTrimBounds(buffer, 30, 0);
    expect(bounds).toMatchObject({ left: 2, top: 2, width: 2, height: 2 });
    expect(bounds?.reductionPercentage).toBeGreaterThan(0);
  });

  it("keeps the whole pastel block when a moved edge lands on it", () => {
    const buffer = solid(6, 6, [249, 246, 243, 255]);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 4; x++) {
        buffer.data.set([185, 153, 237, 255], (y * 6 + x) * 4);
      }
    buffer.data.set([115, 100, 221, 255], (3 * 6 + 1) * 4);
    expect(findTrimBounds(buffer, 30, 0, new Uint8ClampedArray([249, 246, 243]))).toMatchObject({
      left: 0,
      top: 0,
      width: 4,
      height: 5,
    });
  });

  it("expands the crop by padding without leaving the image", () => {
    const buffer = solid(6, 6, [0, 255, 0, 255]);
    const offset = (2 * 6 + 2) * 4;
    buffer.data[offset] = 255;
    buffer.data[offset + 1] = 0;
    buffer.data[offset + 2] = 0;
    buffer.data[offset + 3] = 255;

    const bounds = findTrimBounds(buffer, 30, 1);
    expect(bounds).toMatchObject({ left: 1, top: 1, width: 3, height: 3 });
  });
});
