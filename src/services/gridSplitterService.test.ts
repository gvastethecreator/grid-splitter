// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { extractDominantColors, splitImageGridInWorker } from "@/services/gridSplitterService";
import type { MainMessage, WorkerMessage } from "@/types";

let nextWorkerMessage: Omit<WorkerMessage, "requestId">;
let autoRespond = true;
let postedMessages: MainMessage[] = [];

class MockWorker {
  private static listeners = new Set<(event: MessageEvent<WorkerMessage>) => void>();

  addEventListener(type: string, listener: (event: MessageEvent<WorkerMessage>) => void) {
    if (type === "message") MockWorker.listeners.add(listener);
  }

  removeEventListener(type: string, listener: (event: MessageEvent<WorkerMessage>) => void) {
    if (type === "message") MockWorker.listeners.delete(listener);
  }

  static emit(message: WorkerMessage) {
    const event = { data: message } as MessageEvent<WorkerMessage>;
    for (const listener of MockWorker.listeners) listener(event);
  }

  postMessage(message: MainMessage) {
    postedMessages.push(message);
    if (!autoRespond) return;
    queueMicrotask(() => {
      MockWorker.emit({ ...nextWorkerMessage, requestId: message.requestId } as WorkerMessage);
    });
  }
}

const createElement = document.createElement.bind(document);

describe("gridSplitterService", () => {
  beforeEach(() => {
    autoRespond = true;
    postedMessages = [];
    vi.stubGlobal("Worker", MockWorker);
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ close: vi.fn() })),
    );
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:generated-result");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps successful worker results into blob URLs", async () => {
    nextWorkerMessage = {
      payload: {
        detectedLayout: { cols: 2, rows: 2 },
        images: [
          {
            blob: new Blob(["asset"], { type: "image/png" }),
            height: 64,
            id: 0,
            originalIndex: 0,
            reductionPercentage: 10,
            width: 64,
          },
        ],
      },
      type: "SUCCESS",
    };

    const file = new File(["grid"], "grid.png", { type: "image/png" });
    const result = await splitImageGridInWorker(file, {
      autoDetect: true,
      bgRemoveColor: "#00ff00",
      bgRemoveEnabled: false,
      bgRemoveSmoothness: 15,
      bgRemoveSpill: 20,
      bgRemoveTolerance: 25,
      cols: 3,
      padding: 0,
      pixelSnappingColors: 16,
      pixelSnappingEnabled: false,
      pixelSnappingPalette: undefined,
      pixelSnappingQuantize: true,
      pixelSnappingSize: 64,
      rows: 3,
      threshold: 30,
    });

    expect(result.detectedLayout).toEqual({ cols: 2, rows: 2 });
    expect(result.images[0]).toMatchObject({
      dataUrl: "blob:generated-result",
      height: 64,
      id: 0,
      reductionPercentage: 10,
      width: 64,
    });
  });

  it("rejects when the worker returns an error", async () => {
    nextWorkerMessage = {
      payload: "worker failed",
      type: "ERROR",
    };

    await expect(
      splitImageGridInWorker(new File(["grid"], "grid.png", { type: "image/png" }), {
        autoDetect: false,
        bgRemoveColor: "#00ff00",
        bgRemoveEnabled: false,
        bgRemoveSmoothness: 15,
        bgRemoveSpill: 20,
        bgRemoveTolerance: 25,
        cols: 3,
        padding: 0,
        pixelSnappingColors: 16,
        pixelSnappingEnabled: false,
        pixelSnappingPalette: undefined,
        pixelSnappingQuantize: true,
        pixelSnappingSize: 64,
        rows: 3,
        threshold: 30,
      }),
    ).rejects.toThrow("worker failed");
  });

  it("correlates concurrent responses by request id", async () => {
    autoRespond = false;
    const options = {
      autoDetect: false,
      bgRemoveColor: "#00ff00",
      bgRemoveEnabled: false,
      bgRemoveSmoothness: 15,
      bgRemoveSpill: 20,
      bgRemoveTolerance: 25,
      cols: 2,
      padding: 0,
      pixelSnappingColors: 16,
      pixelSnappingEnabled: false,
      pixelSnappingPalette: undefined,
      pixelSnappingQuantize: true,
      pixelSnappingSize: 64,
      rows: 2,
      threshold: 30,
    };
    const first = splitImageGridInWorker(new File(["first"], "first.png"), options);
    const second = splitImageGridInWorker(new File(["second"], "second.png"), options);

    await vi.waitFor(() => expect(postedMessages).toHaveLength(2));
    const firstId = postedMessages[0]!.requestId;
    const secondId = postedMessages[1]!.requestId;
    MockWorker.emit({
      requestId: secondId,
      type: "SUCCESS",
      payload: { detectedLayout: { cols: 4, rows: 4 }, images: [] },
    });
    MockWorker.emit({
      requestId: firstId,
      type: "SUCCESS",
      payload: { detectedLayout: { cols: 2, rows: 2 }, images: [] },
    });

    await expect(first).resolves.toMatchObject({ detectedLayout: { cols: 2, rows: 2 } });
    await expect(second).resolves.toMatchObject({ detectedLayout: { cols: 4, rows: 4 } });
  });

  it("extracts dominant colors from a small sampled canvas", () => {
    vi.spyOn(document, "createElement").mockImplementation((tagName: string) => {
      if (tagName === "canvas") {
        return {
          getContext: () => ({
            drawImage: vi.fn(),
            getImageData: vi.fn(() => ({
              data: new Uint8ClampedArray([
                255, 0, 0, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255,
              ]),
            })),
          }),
          height: 0,
          width: 0,
        } as unknown as HTMLCanvasElement;
      }

      return createElement(tagName);
    });

    const colors = extractDominantColors({} as HTMLImageElement, 2);

    expect(colors).toHaveLength(2);
    expect(colors).toContain("#ff0000");
    expect(colors).toContain("#00ff00");
  });
});
