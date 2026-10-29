/// <reference lib="webworker" />

import { applyChromaKey } from "@/lib/chromaKey";
import { buildDetectedCells, computeWorkSize, detectGridFromBuffer } from "@/lib/detectGrid";
import { detectSprites } from "@/lib/detectSprites";
import { buildManualGrid, getScaledDimensions } from "@/lib/grid";
import { quantizePixelBuffer } from "@/lib/pixelSnap";
import { findTrimBounds } from "@/lib/trimImage";
import type {
  GridCell,
  MainMessage,
  SplitOptions,
  WorkerMessage,
  WorkerProcessResult,
  WorkerProcessedImage,
} from "@/types";

const workerScope = self as DedicatedWorkerGlobalScope;

const applyChromaToCanvas = (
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

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  applyChromaKey(imageData, colorHex, tolerancePercent, smoothnessPercent, spillPercent);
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

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const bounds = findTrimBounds(imageData, thresholdPercent, padding);
  if (!bounds) {
    return { canvas, reductionPercentage: 0 };
  }

  const trimmedCanvas = new OffscreenCanvas(bounds.width, bounds.height);
  const trimmedContext = trimmedCanvas.getContext("2d");
  trimmedContext?.drawImage(
    canvas,
    bounds.left,
    bounds.top,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height,
  );

  return { canvas: trimmedCanvas, reductionPercentage: bounds.reductionPercentage };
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
    const imageData = snappedContext.getImageData(0, 0, snappedCanvas.width, snappedCanvas.height);
    quantizePixelBuffer(imageData, colorCount, fixedPalette);
    snappedContext.putImageData(imageData, 0, 0);
  }

  return snappedCanvas;
};

const detectGrid = (image: ImageBitmap) => {
  const { workWidth, workHeight, scale } = computeWorkSize(image.width, image.height);
  const canvas = new OffscreenCanvas(workWidth, workHeight);
  const context = canvas.getContext("2d");

  if (!context) {
    return null;
  }

  context.drawImage(image, 0, 0, workWidth, workHeight);
  return detectGridFromBuffer(context.getImageData(0, 0, workWidth, workHeight), scale);
};

const processCell = async (
  mainCanvas: OffscreenCanvas,
  cell: GridCell,
  index: number,
  options: SplitOptions,
  spriteLabels?: Uint32Array,
): Promise<WorkerProcessedImage> => {
  const padding = spriteLabels ? options.padding : 0;
  let cellCanvas = new OffscreenCanvas(cell.w + padding * 2, cell.h + padding * 2);
  const cellContext = cellCanvas.getContext("2d");
  cellContext?.drawImage(
    mainCanvas,
    cell.x,
    cell.y,
    cell.w,
    cell.h,
    padding,
    padding,
    cell.w,
    cell.h,
  );

  if (spriteLabels && cellContext) {
    const pixels = cellContext.getImageData(padding, padding, cell.w, cell.h);
    for (let y = 0; y < cell.h; y += 1) {
      for (let x = 0; x < cell.w; x += 1) {
        if (spriteLabels[(cell.y + y) * mainCanvas.width + cell.x + x] !== index + 1) {
          pixels.data.fill(0, (y * cell.w + x) * 4, (y * cell.w + x + 1) * 4);
        }
      }
    }
    cellContext.putImageData(pixels, padding, padding);
  }

  if (options.bgRemoveEnabled && !spriteLabels) {
    applyChromaToCanvas(
      cellCanvas,
      options.bgRemoveColor,
      options.bgRemoveTolerance,
      options.bgRemoveSmoothness,
      options.bgRemoveSpill,
    );
  }

  let reductionPercentage = 0;
  if (options.threshold > 0 && !spriteLabels) {
    const trimmed = trimCanvas(cellCanvas, options.threshold, options.padding);
    cellCanvas = trimmed.canvas;
    reductionPercentage = trimmed.reductionPercentage;
  }

  if (options.pixelSnappingEnabled) {
    cellCanvas = applyPixelSnapping(
      cellCanvas,
      options.pixelSnappingSize,
      options.pixelSnappingQuantize,
      options.pixelSnappingColors,
      options.pixelSnappingPalette,
    );
  }

  return {
    blob: await cellCanvas.convertToBlob({ type: "image/png" }),
    height: cellCanvas.height,
    id: index,
    originalIndex: index,
    reductionPercentage,
    width: cellCanvas.width,
    sourceBounds: cell,
  };
};

const processGrid = async (
  image: ImageBitmap,
  options: SplitOptions,
): Promise<WorkerProcessResult> => {
  let gridCells: GridCell[];
  let detectedLayout: WorkerProcessResult["detectedLayout"];
  let spriteLabels: Uint32Array | undefined;
  let excludedStrays: GridCell[] | undefined;
  const mainCanvas = new OffscreenCanvas(image.width, image.height);
  const mainContext = mainCanvas.getContext("2d");
  if (!mainContext) throw new Error("Could not create the image canvas.");
  mainContext.drawImage(image, 0, 0);

  if (options.mode === "dynamic") {
    if (options.bgRemoveEnabled) {
      applyChromaToCanvas(
        mainCanvas,
        options.bgRemoveColor,
        options.bgRemoveTolerance,
        options.bgRemoveSmoothness,
        options.bgRemoveSpill,
      );
    }
    const detected = detectSprites(
      mainContext.getImageData(0, 0, image.width, image.height),
      options.spriteCount,
      options.sprites,
    );
    const strays = detected.strays.map((stray) => stray.cell);
    gridCells = options.includeStrays ? [...detected.cells, ...strays] : detected.cells;
    excludedStrays = options.includeStrays ? [] : strays;
    spriteLabels = detected.labels;
  } else if (options.autoDetect) {
    const detectedGrid = detectGrid(image);
    if (detectedGrid) {
      detectedLayout = { rows: detectedGrid.rows.length, cols: detectedGrid.cols.length };
      gridCells = buildDetectedCells(detectedGrid);
    } else {
      gridCells = buildManualGrid(image.width, image.height, options.rows, options.cols);
    }
  } else {
    gridCells = buildManualGrid(image.width, image.height, options.rows, options.cols);
  }

  const images = await Promise.all(
    gridCells.map((cell, index) => processCell(mainCanvas, cell, index, options, spriteLabels)),
  );

  return { detectedLayout, excludedStrays, images };
};

const handleMessage = async (message: MainMessage) => {
  const { imageBitmap, options, requestId } = message;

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

let workQueue: Promise<void> = Promise.resolve();

workerScope.onmessage = (event: MessageEvent<MainMessage>) => {
  workQueue = workQueue.then(
    () => handleMessage(event.data),
    () => handleMessage(event.data),
  );
};

export {};
