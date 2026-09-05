import { describe, expect, it } from "vitest";

import { getColorDistance, packRgb, unpackRgb } from "@/lib/pixels";

describe("pixel helpers", () => {
  it("packs and unpacks RGB without colliding on distinct colors", () => {
    expect(unpackRgb(packRgb(15, 56, 15))).toEqual([15, 56, 15]);
    expect(packRgb(255, 0, 0)).not.toBe(packRgb(0, 255, 0));
  });

  it("gives a larger distance to dissimilar colors than to identical colors", () => {
    expect(getColorDistance([0, 0, 0], [0, 0, 0])).toBe(0);
    expect(getColorDistance([0, 255, 0], [255, 0, 0])).toBeGreaterThan(
      getColorDistance([0, 255, 0], [0, 200, 0]),
    );
  });
});
