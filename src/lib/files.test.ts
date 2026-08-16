import { describe, expect, it } from "vite-plus/test";

import { MAX_IMAGE_FILE_SIZE, formatFileSize, validateImageFile } from "@/lib/files";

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

  it("formats human readable sizes", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1024)).toBe("1.00 KB");
    expect(formatFileSize(1024 * 1024)).toBe("1.00 MB");
  });
});
