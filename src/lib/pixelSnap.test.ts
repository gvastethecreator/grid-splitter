import { describe, expect, it } from "vitest";

import { quantizePixelBuffer } from "@/lib/pixelSnap";

const fill = (count: number, rgba: [number, number, number, number]) => {
  const data = new Uint8ClampedArray(count * 4);
  for (let index = 0; index < count; index += 1) {
    const offset = index * 4;
    data[offset] = rgba[0];
    data[offset + 1] = rgba[1];
    data[offset + 2] = rgba[2];
    data[offset + 3] = rgba[3];
  }
  return data;
};

describe("quantizePixelBuffer", () => {
  it("maps opaque pixels onto a fixed palette", () => {
    const data = new Uint8ClampedArray([250, 10, 10, 255, 10, 250, 10, 255]);
    quantizePixelBuffer({ data, width: 2, height: 1 }, 2, ["#ff0000", "#00ff00"]);

    expect(data[0]).toBe(255);
    expect(data[1]).toBe(0);
    expect(data[2]).toBe(0);
    expect(data[4]).toBe(0);
    expect(data[5]).toBe(255);
    expect(data[6]).toBe(0);
  });

  it("reduces a two-color field to two quantized colors", () => {
    const reds = fill(32, [240, 8, 8, 255]);
    const greens = fill(32, [8, 240, 8, 255]);
    const data = new Uint8ClampedArray(64 * 4);
    data.set(reds, 0);
    data.set(greens, 32 * 4);

    const started = performance.now();
    quantizePixelBuffer({ data, width: 8, height: 8 }, 2);
    const elapsed = performance.now() - started;

    const unique = new Set<string>();
    for (let index = 0; index < data.length; index += 4) {
      unique.add(`${data[index]},${data[index + 1]},${data[index + 2]}`);
    }

    expect(unique.size).toBe(2);
    expect(elapsed).toBeLessThan(50);
  });

  it("skips nearly transparent pixels when using a palette", () => {
    const data = new Uint8ClampedArray([250, 10, 10, 40]);
    quantizePixelBuffer({ data, width: 1, height: 1 }, 2, ["#0000ff"]);
    expect([...data]).toEqual([250, 10, 10, 40]);
  });
});
