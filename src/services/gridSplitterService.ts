import { extractDominantColors } from "@/lib/palette";
import type { MainMessage, ProcessResult, SplitOptions, WorkerMessage } from "@/types";

export { extractDominantColors };

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<
  number,
  {
    resolve: (result: ProcessResult) => void;
    reject: (error: Error) => void;
  }
>();

const settleWorkerMessage = (event: MessageEvent<WorkerMessage>) => {
  const pending = pendingRequests.get(event.data.requestId);
  if (!pending) {
    return;
  }

  pendingRequests.delete(event.data.requestId);
  if (event.data.type === "ERROR") {
    pending.reject(new Error(event.data.payload));
    return;
  }

  pending.resolve({
    ...event.data.payload,
    preview: event.data.payload.preview
      ? URL.createObjectURL(event.data.payload.preview)
      : undefined,
    images: event.data.payload.images.map((image) => ({
      ...image,
      dataUrl: URL.createObjectURL(image.blob),
    })),
  });
};

const rejectPendingRequests = (event: ErrorEvent) => {
  const error = new Error(event.message || "The image worker stopped responding.");
  for (const pending of pendingRequests.values()) {
    pending.reject(error);
  }
  pendingRequests.clear();
  workerInstance?.terminate();
  workerInstance = null;
};

const getWorker = (): Worker => {
  if (!workerInstance) {
    workerInstance = new Worker(new URL("../workers/gridSplitter.worker.ts", import.meta.url), {
      type: "module",
    });
    workerInstance.addEventListener("message", settleWorkerMessage);
    workerInstance.addEventListener("error", rejectPendingRequests);
  }

  return workerInstance;
};

export const resetGridSplitterWorker = (): void => {
  for (const pending of pendingRequests.values()) {
    pending.reject(new Error("The image worker was reset."));
  }
  pendingRequests.clear();
  workerInstance?.terminate();
  workerInstance = null;
};

export const splitImageGridInWorker = async (
  file: File,
  options: SplitOptions,
): Promise<ProcessResult> => {
  const imageBitmap = await createImageBitmap(file);
  const worker = getWorker();
  const requestId = nextRequestId++;

  return new Promise((resolve, reject) => {
    pendingRequests.set(requestId, { reject, resolve });
    try {
      worker.postMessage({ imageBitmap, options, requestId } satisfies MainMessage, [imageBitmap]);
    } catch (error) {
      pendingRequests.delete(requestId);
      imageBitmap.close();
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
};
