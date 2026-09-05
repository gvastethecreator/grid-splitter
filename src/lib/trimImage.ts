import { calculateReductionPercentage } from "@/lib/grid";
import { getByte, type PixelBuffer } from "@/lib/pixels";

export interface TrimBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  reductionPercentage: number;
}

export const findTrimBounds = (
  buffer: PixelBuffer,
  thresholdPercent: number,
  padding: number,
): TrimBounds | null => {
  const { data, width, height } = buffer;
  const threshold = (thresholdPercent / 100) * 765;
  const backgroundRed = getByte(data, 0);
  const backgroundGreen = getByte(data, 1);
  const backgroundBlue = getByte(data, 2);

  let top = 0;
  let bottom = height - 1;
  let left = 0;
  let right = width - 1;
  let found = false;

  const exceedsThreshold = (offset: number) => {
    if ((data[offset + 3] ?? 0) <= 20) {
      return false;
    }

    const diff =
      Math.abs((data[offset] ?? 0) - backgroundRed) +
      Math.abs((data[offset + 1] ?? 0) - backgroundGreen) +
      Math.abs((data[offset + 2] ?? 0) - backgroundBlue);

    return diff > threshold;
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (exceedsThreshold((y * width + x) * 4)) {
        top = y;
        found = true;
        break;
      }
    }
    if (found) {
      break;
    }
  }

  if (!found) {
    return null;
  }

  found = false;
  for (let y = height - 1; y >= top; y -= 1) {
    for (let x = 0; x < width; x += 1) {
      if (exceedsThreshold((y * width + x) * 4)) {
        bottom = y;
        found = true;
        break;
      }
    }
    if (found) {
      break;
    }
  }

  found = false;
  for (let x = 0; x < width; x += 1) {
    for (let y = top; y <= bottom; y += 1) {
      if (exceedsThreshold((y * width + x) * 4)) {
        left = x;
        found = true;
        break;
      }
    }
    if (found) {
      break;
    }
  }

  found = false;
  for (let x = width - 1; x >= left; x -= 1) {
    for (let y = top; y <= bottom; y += 1) {
      if (exceedsThreshold((y * width + x) * 4)) {
        right = x;
        found = true;
        break;
      }
    }
    if (found) {
      break;
    }
  }

  const contentLeft = Math.max(0, left - padding);
  const contentTop = Math.max(0, top - padding);
  const contentRight = Math.min(width - 1, right + padding);
  const contentBottom = Math.min(height - 1, bottom + padding);
  const finalWidth = contentRight - contentLeft + 1;
  const finalHeight = contentBottom - contentTop + 1;

  return {
    left: contentLeft,
    top: contentTop,
    right: contentRight,
    bottom: contentBottom,
    width: finalWidth,
    height: finalHeight,
    reductionPercentage: calculateReductionPercentage(width, height, finalWidth, finalHeight),
  };
};
