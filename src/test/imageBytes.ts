const be32 = (value: number) => [
  value >>> 24,
  (value >>> 16) & 255,
  (value >>> 8) & 255,
  value & 255,
];

/** Smallest PNG prefix that carries dimensions: signature plus IHDR. */
export const pngHeader = (width: number, height: number) =>
  new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0,
    0,
    0,
    13,
    0x49,
    0x48,
    0x44,
    0x52,
    ...be32(width),
    ...be32(height),
  ]);

export const pngFile = (name = "sheet.png", width = 1080, height = 1080) =>
  new File([pngHeader(width, height)], name, { type: "image/png" });
