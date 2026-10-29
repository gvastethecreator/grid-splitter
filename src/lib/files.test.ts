import { describe, expect, it } from "vitest";

import { pngHeader } from "@/test/imageBytes";
import {
  MAX_IMAGE_FILE_SIZE,
  formatFileSize,
  readImageSize,
  validateImageBudget,
  validateImageFile,
} from "@/lib/files";

const le24 = (value: number) => [value & 255, (value >>> 8) & 255, (value >>> 16) & 255];
const text = (value: string) => [...value].map((char) => char.charCodeAt(0));

const jpegHeader = (width: number, height: number) =>
  new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0,
    6,
    0,
    0,
    0,
    0,
    0xff,
    0xc0,
    0,
    11,
    8,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    1,
  ]);

const webpHeader = (width: number, height: number) =>
  new Uint8Array([
    ...text("RIFF"),
    0,
    0,
    0,
    0,
    ...text("WEBPVP8X"),
    10,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    ...le24(width - 1),
    ...le24(height - 1),
  ]);

describe("file helpers", () => {
  it("accepts supported image formats under the size limit", () => {
    const file = new File(["123"], "sprite.webp", { type: "image/webp" });
    expect(validateImageFile(file)).toEqual({ valid: true });
  });

  it("rejects unsupported formats", () => {
    const file = new File(["123"], "notes.txt", { type: "text/plain" });
    expect(validateImageFile(file)).toEqual({
      reason: "Only JPG, PNG, and WEBP files are supported.",
      valid: false,
    });
  });

  it("rejects files above the max size", () => {
    const file = new File([new Uint8Array(MAX_IMAGE_FILE_SIZE + 1)], "huge.png", {
      type: "image/png",
    });

    expect(validateImageFile(file)).toEqual({
      reason: "The image exceeds the 10 MB limit.",
      valid: false,
    });
  });

  it("reads PNG, JPEG, and WEBP dimensions from the header alone", () => {
    expect(readImageSize(pngHeader(300, 200))).toEqual({ width: 300, height: 200 });
    expect(readImageSize(jpegHeader(640, 480))).toEqual({ width: 640, height: 480 });
    expect(readImageSize(webpHeader(1200, 800))).toEqual({ width: 1200, height: 800 });
    expect(readImageSize(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("rejects an image over the pixel budget before it is decoded", async () => {
    const png = (width: number, height: number) =>
      new File([pngHeader(width, height)], "sheet.png", { type: "image/png" });

    expect(await validateImageBudget(png(8192, 4096))).toEqual({ valid: true });
    const tooBig = await validateImageBudget(png(9000, 9000));
    expect(tooBig.valid).toBe(false);
    expect(tooBig.reason).toMatch(/9000 × 9000 px \(81\.0 MP\).*limit is 33\.5 MP/);
    expect((await validateImageBudget(png(20000, 10))).valid).toBe(false);
    const unreadable = await validateImageBudget(
      new File(["nope"], "x.png", { type: "image/png" }),
    );
    expect(unreadable.reason).toMatch(/header could not be read/);
  });

  it("formats human readable sizes", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1024)).toBe("1.00 KB");
    expect(formatFileSize(1024 * 1024)).toBe("1.00 MB");
  });
});
