import { rgbToHex } from "@/lib/colors";
import type { MainMessage, ProcessResult, SplitOptions, WorkerMessage } from "@/types";

let workerInstance: Worker | null = null;

const getWorker = (): Worker => {
  if (!workerInstance) {
    workerInstance = new Worker(new URL("../workers/gridSplitter.worker.ts", import.meta.url), {
      type: "module",
    });
  }

  return workerInstance;
};

export const splitImageGridInWorker = async (
  file: File,
  options: SplitOptions,
): Promise<ProcessResult> => {
  const imageBitmap = await createImageBitmap(file);
  const worker = getWorker();

  return new Promise((resolve, reject) => {
    const handleMessage = (event: MessageEvent<WorkerMessage>) => {
      worker.removeEventListener("message", handleMessage);

      if (event.data.type === "ERROR") {
        reject(new Error(event.data.payload));
        return;
      }

      resolve({
        detectedLayout: event.data.payload.detectedLayout,
        images: event.data.payload.images.map((image) => ({
          ...image,
          dataUrl: URL.createObjectURL(image.blob),
        })),
      });
    };

    worker.addEventListener("message", handleMessage);
    worker.postMessage({ imageBitmap, options } satisfies MainMessage, [imageBitmap]);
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
  const colorCounts = new Map<string, number>();

  for (let index = 0; index < pixels.length; index += 8) {
    const alpha = pixels[index + 3] ?? 0;
    if (alpha < 128) {
      continue;
    }

    const red = Math.round((pixels[index] ?? 0) / 10) * 10;
    const green = Math.round((pixels[index + 1] ?? 0) / 10) * 10;
    const blue = Math.round((pixels[index + 2] ?? 0) / 10) * 10;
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
