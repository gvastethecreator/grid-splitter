import { hexToRgb } from "@/lib/colors";
import type { PixelBuffer } from "@/lib/pixels";

export const applyChromaKey = (
  buffer: PixelBuffer,
  colorHex: string,
  tolerancePercent: number,
  smoothnessPercent: number,
  spillPercent: number,
): void => {
  const { data } = buffer;
  const target = hexToRgb(colorHex);
  const tr = target.r / 255;
  const tg = target.g / 255;
  const tb = target.b / 255;
  const maxDistance = Math.sqrt(3);
  const tolerance = (tolerancePercent / 100) * maxDistance;
  const smoothness = (smoothnessPercent / 100) * 0.5;
  const spillIntensity = spillPercent / 100;

  for (let index = 0; index < data.length; index += 4) {
    let red = (data[index] ?? 0) / 255;
    let green = (data[index + 1] ?? 0) / 255;
    let blue = (data[index + 2] ?? 0) / 255;
    const alpha = (data[index + 3] ?? 0) / 255;

    if (alpha === 0) {
      continue;
    }

    const deltaR = red - tr;
    const deltaG = green - tg;
    const deltaB = blue - tb;
    const distance = Math.sqrt(deltaR * deltaR + deltaG * deltaG + deltaB * deltaB);

    let mask = 1;
    if (distance < tolerance) {
      mask = 0;
    } else if (distance < tolerance + smoothness) {
      mask = (distance - tolerance) / smoothness;
      mask = Math.pow(mask, 1.5);
    }

    if (spillIntensity > 0 && mask < 0.95) {
      const influence = (1 - mask) * spillIntensity;
      if (target.g >= target.r && target.g >= target.b) {
        const maxRest = (red + blue) / 2;
        if (green > maxRest) {
          green = green * (1 - influence) + maxRest * influence;
        }
      } else if (target.b >= target.r && target.b >= target.g) {
        const maxRest = (red + green) / 2;
        if (blue > maxRest) {
          blue = blue * (1 - influence) + maxRest * influence;
        }
      } else {
        const maxRest = (green + blue) / 2;
        if (red > maxRest) {
          red = red * (1 - influence) + maxRest * influence;
        }
      }
    }

    data[index] = Math.floor(red * 255);
    data[index + 1] = Math.floor(green * 255);
    data[index + 2] = Math.floor(blue * 255);
    data[index + 3] = Math.floor(alpha * mask * 255);
  }
};
