/// <reference lib="webworker" />

import type {
  GridCell,
  MainMessage,
  SplitOptions,
  WorkerMessage,
  WorkerProcessResult,
  WorkerProcessedImage,
} from "@/types";

import { buildManualGrid, calculateReductionPercentage, getScaledDimensions } from "@/lib/grid";

const workerScope = self as DedicatedWorkerGlobalScope;
type RgbTuple = [number, number, number];

const getByte = (data: Uint8ClampedArray, index: number): number => data[index] ?? 0;
const getRgbTuple = (data: Uint8ClampedArray, index: number): RgbTuple => [
  getByte(data, index),
  getByte(data, index + 1),
  getByte(data, index + 2),
];
const getTupleAt = (items: RgbTuple[], index: number): RgbTuple => items[index] ?? [0, 0, 0];

const hexToRgb = (hex: string) => {
  const normalized = hex.replace("#", "");
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
};

const getColorDistance = (left: RgbTuple, right: RgbTuple) => {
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

const applyAdvancedChromaKey = (
  canvas: OffscreenCanvas,
  colorHex: string,
  tolerancePercent: number,
  smoothnessPercent: number,
  spillPercent: number,
) => {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const { width, height } = canvas;
  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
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

  context.putImageData(imageData, 0, 0);
};

const trimCanvas = (
  canvas: OffscreenCanvas,
  thresholdPercent: number,
  padding: number,
): { canvas: OffscreenCanvas; reductionPercentage: number } => {
  const context = canvas.getContext("2d");
  if (!context) {
    return { canvas, reductionPercentage: 0 };
  }

  const { width, height } = canvas;
  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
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
    return { canvas, reductionPercentage: 0 };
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
  const trimmedCanvas = new OffscreenCanvas(finalWidth, finalHeight);
  const trimmedContext = trimmedCanvas.getContext("2d");

  trimmedContext?.drawImage(
    canvas,
    contentLeft,
    contentTop,
    finalWidth,
    finalHeight,
    0,
    0,
    finalWidth,
    finalHeight,
  );

  return {
    canvas: trimmedCanvas,
    reductionPercentage: calculateReductionPercentage(width, height, finalWidth, finalHeight),
  };
};

const quantizeCanvasColors = (
  canvas: OffscreenCanvas,
  colorCount: number,
  fixedPaletteHex?: string[],
) => {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  if (fixedPaletteHex && fixedPaletteHex.length > 0) {
    const palette: RgbTuple[] = fixedPaletteHex.map((hex) => {
      const color = hexToRgb(hex);
      return [color.r, color.g, color.b];
    });

    for (let index = 0; index < data.length; index += 4) {
      if (getByte(data, index + 3) < 128) {
        continue;
      }

      const pixel = getRgbTuple(data, index);
      let best = palette[0] ?? [0, 0, 0];
      let minDistance = Number.POSITIVE_INFINITY;

      for (const candidate of palette) {
        const distance = getColorDistance(pixel, candidate);
        if (distance < minDistance) {
          minDistance = distance;
          best = candidate;
        }
      }

      data[index] = best[0];
      data[index + 1] = best[1];
      data[index + 2] = best[2];
    }
  } else if (colorCount > 0) {
    const pixels: RgbTuple[] = [];
    for (let index = 0; index < data.length; index += 4) {
      if (getByte(data, index + 3) > 220) {
        pixels.push(getRgbTuple(data, index));
      }
    }

    if (pixels.length === 0) {
      return;
    }

    const uniquePixels: RgbTuple[] = [...new Set(pixels.map((pixel) => pixel.join(",")))].map(
      (pixel) => {
        const [red = 0, green = 0, blue = 0] = pixel.split(",").map(Number);
        return [red, green, blue];
      },
    );
    const targetColorCount = Math.min(colorCount, uniquePixels.length);
    const centroids: RgbTuple[] = [uniquePixels[0] ?? [0, 0, 0]];

    while (centroids.length < targetColorCount) {
      let bestCandidate: RgbTuple | null = null;
      let maxDistance = -1;
      const sampleSize = Math.min(uniquePixels.length, 1000);

      for (let index = 0; index < sampleSize; index += 1) {
        const candidateIndex = Math.floor((index * uniquePixels.length) / sampleSize);
        const candidate = uniquePixels[candidateIndex] ?? [0, 0, 0];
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

    for (let iteration = 0; iteration < 12; iteration += 1) {
      const sums: RgbTuple[] = Array.from({ length: centroids.length }, () => [0, 0, 0]);
      const counts = new Uint32Array(centroids.length);

      for (const pixel of pixels) {
        let closestCentroidIndex = 0;
        let minDistance = Number.POSITIVE_INFINITY;

        for (let index = 0; index < centroids.length; index += 1) {
          const distance = getColorDistance(pixel, getTupleAt(centroids, index));
          if (distance < minDistance) {
            minDistance = distance;
            closestCentroidIndex = index;
          }
        }

        const currentSum = getTupleAt(sums, closestCentroidIndex);
        currentSum[0] += pixel[0];
        currentSum[1] += pixel[1];
        currentSum[2] += pixel[2];
        sums[closestCentroidIndex] = currentSum;
        counts[closestCentroidIndex] = (counts[closestCentroidIndex] ?? 0) + 1;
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

    for (let index = 0; index < data.length; index += 4) {
      if (getByte(data, index + 3) < 128) {
        continue;
      }

      const pixel = getRgbTuple(data, index);
      let best = centroids[0] ?? [0, 0, 0];
      let minDistance = Number.POSITIVE_INFINITY;

      for (const centroid of centroids) {
        const distance = getColorDistance(pixel, centroid);
        if (distance < minDistance) {
          minDistance = distance;
          best = centroid;
        }
      }

      data[index] = best[0];
      data[index + 1] = best[1];
      data[index + 2] = best[2];
    }
  }

  context.putImageData(imageData, 0, 0);
};

const applyPixelSnapping = (
  canvas: OffscreenCanvas,
  targetGridSize: number,
  quantize: boolean,
  colorCount: number,
  fixedPalette?: string[],
): OffscreenCanvas => {
  const dimensions = getScaledDimensions(canvas.width, canvas.height, targetGridSize);
  const snappedCanvas = new OffscreenCanvas(dimensions.width, dimensions.height);
  const snappedContext = snappedCanvas.getContext("2d");

  if (!snappedContext) {
    return canvas;
  }

  snappedContext.imageSmoothingEnabled = false;
  snappedContext.drawImage(
    canvas,
    0,
    0,
    canvas.width,
    canvas.height,
    0,
    0,
    dimensions.width,
    dimensions.height,
  );

  if (quantize || (fixedPalette && fixedPalette.length > 0)) {
    quantizeCanvasColors(snappedCanvas, colorCount, fixedPalette);
  }

  return snappedCanvas;
};

const getEnergyProfile = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  axis: "x" | "y",
) => {
  const length = axis === "x" ? width : height;
  const profile = new Float32Array(length);

  if (axis === "y") {
    for (let y = 0; y < height; y += 1) {
      let sum = 0;
      for (let x = 1; x < width; x += 1) {
        const current = (y * width + x) * 4;
        const previous = (y * width + x - 1) * 4;
        sum +=
          Math.abs(getByte(data, current) - getByte(data, previous)) +
          Math.abs(getByte(data, current + 1) - getByte(data, previous + 1)) +
          Math.abs(getByte(data, current + 2) - getByte(data, previous + 2));
      }
      profile[y] = sum;
    }
  } else {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      for (let y = 1; y < height; y += 1) {
        const current = (y * width + x) * 4;
        const previous = ((y - 1) * width + x) * 4;
        sum +=
          Math.abs(getByte(data, current) - getByte(data, previous)) +
          Math.abs(getByte(data, current + 1) - getByte(data, previous + 1)) +
          Math.abs(getByte(data, current + 2) - getByte(data, previous + 2));
      }
      profile[x] = sum;
    }
  }

  return profile;
};

const findSegments = (profile: Float32Array, length: number) => {
  const maxValue = profile.reduce((max, value) => Math.max(max, value), 0);
  const threshold = maxValue * 0.05;
  const segments: Array<{ start: number; end: number; size: number }> = [];

  let start = 0;
  let inSegment = false;
  for (let index = 0; index < length; index += 1) {
    if ((profile[index] ?? 0) > threshold) {
      if (!inSegment) {
        start = index;
        inSegment = true;
      }
    } else if (inSegment) {
      inSegment = false;
      segments.push({ start, end: index, size: index - start });
    }
  }

  if (inSegment) {
    segments.push({ start, end: length, size: length - start });
  }

  const minSize = length * 0.05;
  const validSegments = segments.filter((segment) => segment.size > minSize);
  return validSegments.length > 0 ? validSegments : null;
};

const detectGrid = (image: ImageBitmap) => {
  const workWidth = 600;
  const scale = Math.min(1, workWidth / image.width);
  const workHeight = Math.floor(image.height * scale);
  const canvas = new OffscreenCanvas(workWidth, workHeight);
  const context = canvas.getContext("2d");

  if (!context) {
    return null;
  }

  context.drawImage(image, 0, 0, workWidth, workHeight);
  const imageData = context.getImageData(0, 0, workWidth, workHeight);
  const rowProfile = getEnergyProfile(imageData.data, workWidth, workHeight, "y");
  const colProfile = getEnergyProfile(imageData.data, workWidth, workHeight, "x");
  const rowSegments = findSegments(rowProfile, workHeight);
  const colSegments = findSegments(colProfile, workWidth);

  if (!rowSegments || !colSegments) {
    return null;
  }

  return {
    rows: rowSegments.map((segment) => ({
      start: segment.start / scale,
      size: segment.size / scale,
    })),
    cols: colSegments.map((segment) => ({
      start: segment.start / scale,
      size: segment.size / scale,
    })),
  };
};

const processGrid = async (
  image: ImageBitmap,
  options: SplitOptions,
): Promise<WorkerProcessResult> => {
  const {
    autoDetect,
    threshold,
    padding,
    rows,
    cols,
    bgRemoveEnabled,
    bgRemoveColor,
    bgRemoveTolerance,
    bgRemoveSmoothness,
    bgRemoveSpill,
    pixelSnappingEnabled,
    pixelSnappingSize,
    pixelSnappingQuantize,
    pixelSnappingColors,
    pixelSnappingPalette,
  } = options;

  let finalRows = rows;
  let finalCols = cols;
  let gridCells: GridCell[];
  let detectedLayout: WorkerProcessResult["detectedLayout"];

  if (autoDetect) {
    const detectedGrid = detectGrid(image);
    if (detectedGrid) {
      finalRows = detectedGrid.rows.length;
      finalCols = detectedGrid.cols.length;
      detectedLayout = { rows: finalRows, cols: finalCols };
      gridCells = [];

      for (let row = 0; row < finalRows; row += 1) {
        for (let col = 0; col < finalCols; col += 1) {
          const detectedCol = detectedGrid.cols[col];
          const detectedRow = detectedGrid.rows[row];
          if (!detectedCol || !detectedRow) {
            continue;
          }

          gridCells.push({
            x: detectedCol.start,
            y: detectedRow.start,
            w: detectedCol.size,
            h: detectedRow.size,
          });
        }
      }
    } else {
      gridCells = buildManualGrid(image.width, image.height, rows, cols);
    }
  } else {
    gridCells = buildManualGrid(image.width, image.height, rows, cols);
  }

  const mainCanvas = new OffscreenCanvas(image.width, image.height);
  const mainContext = mainCanvas.getContext("2d");
  mainContext?.drawImage(image, 0, 0);

  const images: WorkerProcessedImage[] = [];
  for (let index = 0; index < gridCells.length; index += 1) {
    const cell = gridCells[index];
    if (!cell) {
      continue;
    }

    let cellCanvas = new OffscreenCanvas(cell.w, cell.h);
    const cellContext = cellCanvas.getContext("2d");
    cellContext?.drawImage(mainCanvas, cell.x, cell.y, cell.w, cell.h, 0, 0, cell.w, cell.h);

    if (bgRemoveEnabled) {
      applyAdvancedChromaKey(
        cellCanvas,
        bgRemoveColor,
        bgRemoveTolerance,
        bgRemoveSmoothness,
        bgRemoveSpill,
      );
    }

    let reductionPercentage = 0;
    if (threshold > 0) {
      const trimmed = trimCanvas(cellCanvas, threshold, padding);
      cellCanvas = trimmed.canvas;
      reductionPercentage = trimmed.reductionPercentage;
    }

    if (pixelSnappingEnabled) {
      cellCanvas = applyPixelSnapping(
        cellCanvas,
        pixelSnappingSize,
        pixelSnappingQuantize,
        pixelSnappingColors,
        pixelSnappingPalette,
      );
    }

    images.push({
      blob: await cellCanvas.convertToBlob({ type: "image/png" }),
      height: cellCanvas.height,
      id: index,
      originalIndex: index,
      reductionPercentage,
      width: cellCanvas.width,
    });
  }

  return { detectedLayout, images };
};

workerScope.onmessage = async (event: MessageEvent<MainMessage>) => {
  const { imageBitmap, options, requestId } = event.data;

  try {
    const result = await processGrid(imageBitmap, options);
    workerScope.postMessage({
      requestId,
      type: "SUCCESS",
      payload: result,
    } satisfies WorkerMessage);
  } catch (error) {
    workerScope.postMessage({
      requestId,
      type: "ERROR",
      payload: error instanceof Error ? error.message : "Error processing the image.",
    } satisfies WorkerMessage);
  } finally {
    imageBitmap.close();
  }
};

export {};
