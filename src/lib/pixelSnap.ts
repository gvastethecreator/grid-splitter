import { hexToRgb } from "@/lib/colors";
import {
  getByte,
  getColorDistance,
  getRgbTuple,
  getTupleAt,
  packRgb,
  writeRgb,
  type PixelBuffer,
  type RgbTuple,
} from "@/lib/pixels";

interface WeightedColor {
  color: RgbTuple;
  count: number;
}

const nearestColor = (pixel: RgbTuple, palette: RgbTuple[]): RgbTuple => {
  let best = palette[0] ?? [0, 0, 0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const candidate of palette) {
    const distance = getColorDistance(pixel, candidate);
    if (distance < minDistance) {
      minDistance = distance;
      best = candidate;
    }
  }

  return best;
};

const collectWeightedPixels = (data: Uint8ClampedArray): WeightedColor[] => {
  const unique = new Map<number, WeightedColor>();

  for (let index = 0; index < data.length; index += 4) {
    if (getByte(data, index + 3) <= 220) {
      continue;
    }

    const color = getRgbTuple(data, index);
    const key = packRgb(color[0], color[1], color[2]);
    const existing = unique.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      unique.set(key, { color, count: 1 });
    }
  }

  return [...unique.values()];
};

const seedCentroids = (weighted: WeightedColor[], targetColorCount: number): RgbTuple[] => {
  const centroids: RgbTuple[] = [weighted[0]?.color ?? [0, 0, 0]];

  while (centroids.length < targetColorCount) {
    let bestCandidate: RgbTuple | null = null;
    let maxDistance = -1;
    const sampleSize = Math.min(weighted.length, 1000);

    for (let index = 0; index < sampleSize; index += 1) {
      const candidateIndex = Math.floor((index * weighted.length) / sampleSize);
      const candidate = weighted[candidateIndex]?.color ?? [0, 0, 0];
      let minDistance = Number.POSITIVE_INFINITY;

      for (const centroid of centroids) {
        const distance = getColorDistance(candidate, centroid);
        if (distance < minDistance) {
          minDistance = distance;
        }
      }

      if (minDistance > maxDistance) {
        maxDistance = minDistance;
        bestCandidate = candidate;
      }
    }

    if (!bestCandidate) {
      break;
    }

    centroids.push(bestCandidate);
  }

  return centroids;
};

const clusterPalette = (weighted: WeightedColor[], colorCount: number): RgbTuple[] => {
  const targetColorCount = Math.min(colorCount, weighted.length);
  const centroids = seedCentroids(weighted, targetColorCount);

  for (let iteration = 0; iteration < 12; iteration += 1) {
    const sums: RgbTuple[] = Array.from({ length: centroids.length }, () => [0, 0, 0]);
    const counts = new Uint32Array(centroids.length);

    for (const sample of weighted) {
      let closestCentroidIndex = 0;
      let minDistance = Number.POSITIVE_INFINITY;

      for (let index = 0; index < centroids.length; index += 1) {
        const distance = getColorDistance(sample.color, getTupleAt(centroids, index));
        if (distance < minDistance) {
          minDistance = distance;
          closestCentroidIndex = index;
        }
      }

      const currentSum = getTupleAt(sums, closestCentroidIndex);
      currentSum[0] += sample.color[0] * sample.count;
      currentSum[1] += sample.color[1] * sample.count;
      currentSum[2] += sample.color[2] * sample.count;
      sums[closestCentroidIndex] = currentSum;
      counts[closestCentroidIndex] = (counts[closestCentroidIndex] ?? 0) + sample.count;
    }

    let changed = false;
    for (let index = 0; index < centroids.length; index += 1) {
      const countAtIndex = counts[index] ?? 0;
      if (countAtIndex === 0) {
        continue;
      }

      const currentSum = getTupleAt(sums, index);
      const currentCentroid = getTupleAt(centroids, index);
      const nextCentroid: RgbTuple = [
        Math.round(currentSum[0] / countAtIndex),
        Math.round(currentSum[1] / countAtIndex),
        Math.round(currentSum[2] / countAtIndex),
      ];

      if (
        nextCentroid[0] !== currentCentroid[0] ||
        nextCentroid[1] !== currentCentroid[1] ||
        nextCentroid[2] !== currentCentroid[2]
      ) {
        centroids[index] = nextCentroid;
        changed = true;
      }
    }

    if (!changed) {
      break;
    }
  }

  return centroids;
};

export const quantizePixelBuffer = (
  buffer: PixelBuffer,
  colorCount: number,
  fixedPaletteHex?: string[],
): void => {
  const { data } = buffer;

  if (fixedPaletteHex && fixedPaletteHex.length > 0) {
    const palette: RgbTuple[] = fixedPaletteHex.map((hex) => {
      const color = hexToRgb(hex);
      return [color.r, color.g, color.b];
    });

    for (let index = 0; index < data.length; index += 4) {
      if (getByte(data, index + 3) < 128) {
        continue;
      }

      writeRgb(data, index, nearestColor(getRgbTuple(data, index), palette));
    }
    return;
  }

  if (colorCount <= 0) {
    return;
  }

  const weighted = collectWeightedPixels(data);
  if (weighted.length === 0) {
    return;
  }

  const centroids = clusterPalette(weighted, colorCount);

  for (let index = 0; index < data.length; index += 4) {
    if (getByte(data, index + 3) < 128) {
      continue;
    }

    writeRgb(data, index, nearestColor(getRgbTuple(data, index), centroids));
  }
};
