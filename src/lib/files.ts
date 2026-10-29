import type { ImageValidationResult } from "@/types";

export const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;
// 8192 x 4096. One RGBA copy is 128 MB and the split keeps several (bitmap, canvas, pixels,
// labels), so this stays under ~1 GB of peak memory and below every browser canvas limit.
const MAX_IMAGE_PIXELS = 8192 * 4096;
const MAX_IMAGE_SIDE = 16384;

const VALID_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const validateImageFile = (file: File): ImageValidationResult => {
  if (!VALID_IMAGE_TYPES.has(file.type)) {
    return {
      valid: false,
      reason: "Only JPG, PNG, and WEBP files are supported.",
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return {
      valid: false,
      reason: "The image exceeds the 10 MB limit.",
    };
  }

  return { valid: true };
};

const u16be = (b: Uint8Array, i: number) => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
const u16le = (b: Uint8Array, i: number) => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
const u24le = (b: Uint8Array, i: number) => u16le(b, i) | ((b[i + 2] ?? 0) << 16);
const u32be = (b: Uint8Array, i: number) => u16be(b, i) * 65536 + u16be(b, i + 2);
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

interface ImageSize {
  width: number;
  height: number;
}

/** Reads width and height from a PNG, JPEG, or WEBP header without decoding pixels. */
export const readImageSize = (bytes: Uint8Array): ImageSize | null => {
  if (ascii(bytes, 1, 3) === "PNG" && ascii(bytes, 12, 4) === "IHDR") {
    return { width: u32be(bytes, 16), height: u32be(bytes, 20) };
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let i = 2; i + 8 < bytes.length;) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1]!;
      if (marker === 0xff) {
        i += 1;
      } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        i += 2;
      } else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: u16be(bytes, i + 7), height: u16be(bytes, i + 5) };
      } else {
        i += 2 + u16be(bytes, i + 2);
      }
    }
    return null;
  }

  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    const chunk = ascii(bytes, 12, 4);
    if (chunk === "VP8X") {
      return { width: 1 + u24le(bytes, 24), height: 1 + u24le(bytes, 27) };
    }
    if (chunk === "VP8L" && bytes[20] === 0x2f) {
      const bits = u24le(bytes, 21) | ((bytes[24] ?? 0) << 24);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
    if (chunk === "VP8 ") {
      return { width: u16le(bytes, 26) & 0x3fff, height: u16le(bytes, 28) & 0x3fff };
    }
  }

  return null;
};

/** Full intake check: type and byte size first, then pixel budget from the header alone. */
export const validateImageBudget = async (file: File): Promise<ImageValidationResult> => {
  const basic = validateImageFile(file);
  if (!basic.valid) return basic;

  const size = readImageSize(new Uint8Array(await file.arrayBuffer()));
  if (!size || size.width < 1 || size.height < 1) {
    return { valid: false, reason: "The image header could not be read. Try re-exporting it." };
  }
  if (
    size.width * size.height > MAX_IMAGE_PIXELS ||
    Math.max(size.width, size.height) > MAX_IMAGE_SIDE
  ) {
    const megapixels = (size.width * size.height) / 1_000_000;
    return {
      valid: false,
      reason: `The image is ${size.width} × ${size.height} px (${megapixels.toFixed(1)} MP). The limit is 33.5 MP (8192 × 4096). Downscale it first.`,
    };
  }
  return { valid: true };
};

export const formatFileSize = (bytes: number): string => {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;

  return `${value.toFixed(exponent === 0 ? 0 : 2)} ${units[exponent]}`;
};
