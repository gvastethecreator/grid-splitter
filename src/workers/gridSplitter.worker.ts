/// <reference lib="webworker" />

import { applyChromaKey } from "@/lib/chromaKey";
import { cornerColor, layout } from "./layout";

import type { CutRect } from "@/types";
import { offsetY, getScaledDimensions } from "@/lib/grid";
import { quantizePixelBuffer } from "@/lib/pixelSnap";
import { findTrimBounds } from "@/lib/trimImage";
import type {
  MainMessage,
  SplitOptions,
  WorkerMessage,
  WorkerProcessResult,
  WorkerProcessedImage,
} from "@/types";

const workerScope = self as DedicatedWorkerGlobalScope;

const trimCanvas = (
  canvas: OffscreenCanvas,
  thresholdPercent: number,
  padding: number,
  corner?: Uint8ClampedArray,
): { canvas: OffscreenCanvas; reductionPercentage: number } => {
  const context = canvas.getContext("2d");
  if (!context) {
    return { canvas, reductionPercentage: 0 };
  }

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  // The moved edge may run through the subject. Sample the original background.
  const bounds = findTrimBounds(imageData, thresholdPercent, padding, corner);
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

function crop(
  main: OffscreenCanvas,
  cell: CutRect,
  o: SplitOptions,
  labels?: Uint32Array,
  corner?: Uint8ClampedArray,
) {
  const padding = labels || (!o.threshold && (o.rects || o.find)) ? o.padding : 0;
  const canvas = new OffscreenCanvas(cell.w + padding * 2, cell.h + padding * 2);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(main, cell.x, cell.y, cell.w, cell.h, padding, padding, cell.w, cell.h);
  if (labels) {
    const pixels = ctx.getImageData(padding, padding, cell.w, cell.h);
    for (let y = 0; y < cell.h; y++) {
      for (let x = 0; x < cell.w; x++) {
        if (labels[(cell.y + y) * main.width + cell.x + x] !== cell.shape) {
          const i = (y * cell.w + x) * 4;
          pixels.data.fill(0, i, i + 4);
        }
      }
    }
    ctx.putImageData(pixels, padding, padding);
  }
  if (o.threshold > 0 && (!labels || o.find || o.rects))
    return trimCanvas(canvas, o.threshold, o.padding, corner);
  return { canvas, reductionPercentage: 0 };
}

const processGrid = async (
  image: ImageBitmap,
  options: SplitOptions,
): Promise<WorkerProcessResult> => {
  const { width, height } = image;
  const main = new OffscreenCanvas(width, height);
  const ctx = main.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not create the image canvas.");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height);
  const corner = cornerColor(pixels);
  if (options.bgRemoveEnabled) {
    applyChromaKey(
      pixels,
      options.bgRemoveColor,
      options.bgRemoveTolerance,
      options.bgRemoveSmoothness,
      options.bgRemoveSpill,
    );
    ctx.putImageData(pixels, 0, 0);
  }
  const { labels, ...plan } = layout(main, pixels, corner, options);
  const preview = options.bgRemoveEnabled ? await main.convertToBlob() : undefined;
  const frames = plan.rects.map((rect) => ({
    rect,
    ...crop(
      main,
      rect,
      options,
      labels,
      !options.bgRemoveEnabled && (options.rects || options.find) ? corner : undefined,
    ),
    keep: rect.keep ?? (!plan.empty.includes(rect.id) && (!rect.speck || options.includeStrays)),
  }));
  const kept = frames.filter((f) => f.keep);
  const w = Math.max(1, ...kept.map((f) => f.canvas.width)),
    h = Math.max(1, ...kept.map((f) => f.canvas.height));
  const images: WorkerProcessedImage[] = [];
  for (const [index, frame] of frames.entries()) {
    let canvas = frame.canvas;
    if (options.sameSize && frame.keep && (canvas.width !== w || canvas.height !== h)) {
      const equal = new OffscreenCanvas(w, h);
      equal
        .getContext("2d")!
        .drawImage(
          canvas,
          Math.round((w - canvas.width) / 2),
          offsetY(h, canvas.height, options.sameSize.align),
        );
      canvas = equal;
    }
    if (options.pixelSnappingEnabled && (!frame.rect.speck || frame.keep)) {
      canvas = applyPixelSnapping(
        canvas,
        options.pixelSnappingSize,
        options.pixelSnappingQuantize,
        options.pixelSnappingColors,
        options.pixelSnappingPalette,
      );
    }
    images.push({
      id: index,
      originalIndex: index,
      sourceBounds: frame.rect,
      width: canvas.width,
      height: canvas.height,
      reductionPercentage: frame.reductionPercentage,
      blob: await canvas.convertToBlob({ type: "image/png" }),
    });
    frame.canvas.width = 1;
  }
  return { ...plan, images, preview };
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
