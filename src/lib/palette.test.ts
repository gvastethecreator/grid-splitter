import { describe, expect, it } from "vitest";

import { extractDominantColorsFromBuffer } from "@/lib/palette";

describe("extractDominantColorsFromBuffer", () => {
  it("returns the most frequent opaque colors", () => {
    const data = new Uint8ClampedArray([
      255, 0, 0, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255,
    ]);

    const colors = extractDominantColorsFromBuffer(data, 2);
    expect(colors).toHaveLength(2);
    expect(colors).toContain("#ff0000");
    expect(colors).toContain("#00ff00");
  });

  it("ignores transparent samples", () => {
    const data = new Uint8ClampedArray([255, 0, 0, 10, 0, 0, 0, 0, 0, 0, 255, 255, 0, 0, 0, 0]);
    expect(extractDominantColorsFromBuffer(data, 2)).toEqual(["#0000ff"]);
  });
});
