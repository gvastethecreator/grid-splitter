export type PixelBuffer = {
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

export type RgbTuple = [number, number, number];

export const getByte = (data: Uint8ClampedArray, index: number): number => data[index] ?? 0;

export const getRgbTuple = (data: Uint8ClampedArray, index: number): RgbTuple => [
  getByte(data, index),
  getByte(data, index + 1),
  getByte(data, index + 2),
];

export const getTupleAt = (items: RgbTuple[], index: number): RgbTuple => items[index] ?? [0, 0, 0];

export const packRgb = (red: number, green: number, blue: number): number =>
  (red << 16) | (green << 8) | blue;

export const unpackRgb = (packed: number): RgbTuple => [
  (packed >> 16) & 255,
  (packed >> 8) & 255,
  packed & 255,
];

export const getColorDistance = (left: RgbTuple, right: RgbTuple): number => {
  const [r1, g1, b1] = left;
  const [r2, g2, b2] = right;
  const redMean = (r1 + r2) / 2;
  const deltaR = r1 - r2;
  const deltaG = g1 - g2;
  const deltaB = b1 - b2;
  const weightR = 2 + redMean / 256;
  const weightG = 4;
  const weightB = 2 + (255 - redMean) / 256;

  return weightR * deltaR * deltaR + weightG * deltaG * deltaG + weightB * deltaB * deltaB;
};

export const writeRgb = (data: Uint8ClampedArray, index: number, color: RgbTuple): void => {
  data[index] = color[0];
  data[index + 1] = color[1];
  data[index + 2] = color[2];
};
