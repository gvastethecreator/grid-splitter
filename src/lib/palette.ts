import { rgbToHex } from "@/lib/colors";
import { getByte } from "@/lib/pixels";

export const extractDominantColorsFromBuffer = (data: Uint8ClampedArray, count = 6): string[] => {
  const colorCounts = new Map<string, number>();

  for (let index = 0; index < data.length; index += 8) {
    const alpha = getByte(data, index + 3);
    if (alpha < 128) {
      continue;
    }

    const red = Math.round(getByte(data, index) / 10) * 10;
    const green = Math.round(getByte(data, index + 1) / 10) * 10;
    const blue = Math.round(getByte(data, index + 2) / 10) * 10;
    const key = `${red},${green},${blue}`;

    colorCounts.set(key, (colorCounts.get(key) ?? 0) + 1);
  }

  return [...colorCounts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, count)
    .map(([value]) => {
      const [red = 0, green = 0, blue = 0] = value.split(",").map(Number);
      return rgbToHex(red, green, blue);
    });
};

export const extractDominantColors = (image: HTMLImageElement, count = 6): string[] => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");

  if (!context) {
    return [];
  }

  context.drawImage(image, 0, 0, 64, 64);
  const pixels = context.getImageData(0, 0, 64, 64).data;
  return extractDominantColorsFromBuffer(pixels, count);
};
