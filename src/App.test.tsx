// @vitest-environment jsdom

import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { createDefaultSplitOptions } from "@/lib/splitOptions";
import { splitImageGridInWorker } from "@/services/gridSplitterService";
import { pngFile } from "@/test/imageBytes";

vi.mock("@/services/gridSplitterService", () => ({
  splitImageGridInWorker: vi.fn(),
}));

const mockedSplitImageGridInWorker = vi.mocked(splitImageGridInWorker);

const sourceFile = pngFile("grid.png");
const FILE_INPUT = /drop an image, paste it, or choose a file/i;
const EMPTY_HEADING = /drop a picture/i;

const slice = (id: number, reductionPercentage = 0) => ({
  dataUrl: `blob:asset-${id + 1}`,
  height: 200,
  id,
  originalIndex: id,
  reductionPercentage,
  width: 200,
});

const fourSlices = {
  rects: [0, 1, 2, 3].map((i) => ({
    id: i + 1,
    x: (i % 2) * 540,
    y: Math.floor(i / 2) * 540,
    w: 540,
    h: 540,
  })),
  notice: "Found 2 rows of 2",
  detectedLayout: { cols: 2, rows: 2 },
  images: [slice(0, 12), slice(1), slice(2, 8), slice(3, 4)],
};

const uploadSource = async (file = sourceFile) => {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(FILE_INPUT), { target: { files: [file] } });
  });
};

const waitForCuts = () =>
  waitFor(() => expect(screen.getByRole("button", { name: /save \d+/i })).toBeEnabled());

beforeAll(() => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-image");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

  class MockImage {
    naturalHeight = 1080;
    naturalWidth = 1080;
    onerror: null | (() => void) = null;
    onload: null | (() => void) = null;
    currentSrc = "";

    get src() {
      return this.currentSrc;
    }

    set src(value: string) {
      this.currentSrc = value;
      queueMicrotask(() => this.onload?.());
    }
  }

  vi.stubGlobal("Image", MockImage);

  HTMLCanvasElement.prototype.getContext = vi.fn(
    () =>
      ({
        clearRect: vi.fn(),
        drawImage: vi.fn(),
        getImageData: vi.fn(() => ({ data: new Uint8ClampedArray([0, 255, 0, 255]) })),
      }) as unknown as ReturnType<HTMLCanvasElement["getContext"]>,
  ) as typeof HTMLCanvasElement.prototype.getContext;
});

beforeEach(() => {
  mockedSplitImageGridInWorker.mockReset();
});

describe("App", () => {
  it("opens pasted images, keeps field editing intact, and replaces the current source", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);

    const paste = createEvent.paste(window, { clipboardData: { files: [sourceFile] } });
    await act(async () => {
      fireEvent(window, paste);
    });
    await waitForCuts();
    expect(paste.defaultPrevented).toBe(true);
    expect(screen.getByText("grid.png")).toBeInTheDocument();

    const field = screen.getByRole("spinbutton", { name: "Rows" });
    const fieldPaste = createEvent.paste(field, { clipboardData: { files: [sourceFile] } });
    fireEvent(field, fieldPaste);
    expect(fieldPaste.defaultPrevented).toBe(false);

    await act(async () => {
      fireEvent.paste(window, {
        clipboardData: { files: [new File(["gif"], "unsupported.gif", { type: "image/gif" })] },
      });
    });
    expect(
      await screen.findByText("That is not a picture this can read. Use PNG, JPG or WebP"),
    ).toBeInTheDocument();
    expect(screen.getByText("grid.png")).toBeInTheDocument();
    expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.paste(window, { clipboardData: { files: [pngFile("pasted.png")] } });
    });
    await waitFor(() => expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(2));
    expect(screen.getByText("pasted.png")).toBeInTheDocument();
    expect(screen.queryByText("grid.png")).not.toBeInTheDocument();
    expect(mockedSplitImageGridInWorker.mock.calls[1]?.[1]).toMatchObject({
      autoDetect: true,
      mode: "grid",
    });
  });

  it("opens an image dropped anywhere on the window", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);

    await act(async () => {
      fireEvent.drop(window, { dataTransfer: { files: [sourceFile], types: ["Files"] } });
    });
    await waitForCuts();
    expect(screen.getByText("grid.png")).toBeInTheDocument();
  });

  it("rejects an image over the pixel budget before any decoding", async () => {
    render(<App />);
    await uploadSource(pngFile("huge.png", 12000, 12000));

    expect(await screen.findByText(/12000 × 12000 px \(144\.0 MP\)/)).toBeInTheDocument();
    expect(mockedSplitImageGridInWorker).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: EMPTY_HEADING })).toBeVisible();
  });

  it("processes an upload and shows the cuts, the ZIP action, and advanced settings", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);
    await uploadSource();

    await waitForCuts();
    expect(screen.getByRole("region", { name: "Pieces" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save \d+/i })).toHaveTextContent("4");
    expect(screen.getByRole("button", { name: /slice_03.png/ })).toBeEnabled();
    expect(screen.getByText(/found 2 rows of 2/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /find the cuts/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /another picture/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /remove the background/i }));
    expect(screen.getByRole("textbox", { name: /color to remove/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remove #00ff00/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /pick it/i })).toBeInTheDocument();
  });

  it("downloads every cut as one ZIP named after the source", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    const originalFetch = globalThis.fetch;
    const fetchMock = vi.fn(async () => ({
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    }));
    vi.stubGlobal("fetch", fetchMock);
    const anchors: HTMLAnchorElement[] = [];
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      anchors.push(this);
    });
    render(<App />);
    await uploadSource();
    await waitForCuts();

    fireEvent.click(screen.getByRole("button", { name: /save \d+/i }));
    await waitFor(() => expect(anchors).toHaveLength(1));
    expect(anchors[0]?.download).toBe("grid-slices.zip");
    expect(fetchMock).toHaveBeenCalledTimes(4);

    clickSpy.mockRestore();
    vi.stubGlobal("fetch", originalFetch);
  });

  it("does not run a second worker job after auto-detect settles", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);
    await uploadSource();
    await waitForCuts();

    expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(1);
    expect(mockedSplitImageGridInWorker.mock.calls[0]?.[1]).toMatchObject({ autoDetect: true });

    await new Promise((resolve) => {
      window.setTimeout(resolve, 400);
    });
    expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(1);
  });

  it("shows the processing status until the worker resolves", async () => {
    let resolveProcess: ((value: typeof fourSlices) => void) | undefined;
    mockedSplitImageGridInWorker.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProcess = resolve;
        }),
    );
    render(<App />);
    await uploadSource();

    await waitFor(() =>
      expect(screen.getAllByRole("status").map((node) => node.textContent)).toContain("Cutting"),
    );
    expect(screen.getByRole("button", { name: /save \d+/i })).toBeDisabled();

    await waitFor(() => expect(mockedSplitImageGridInWorker).toHaveBeenCalledOnce());
    await act(async () => {
      resolveProcess?.(fourSlices);
    });
    await waitForCuts();
  });

  it("reports a failure and retries from the settings panel", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockedSplitImageGridInWorker.mockRejectedValueOnce(new Error("boom"));
    mockedSplitImageGridInWorker.mockResolvedValueOnce(fourSlices);
    render(<App />);
    await uploadSource();

    expect(await screen.findByRole("alert")).toHaveTextContent("boom");

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    await waitForCuts();
    expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(2);
    consoleErrorSpy.mockRestore();
  });

  it("re-runs auto-detect from the grid control", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);
    await uploadSource();
    await waitForCuts();

    fireEvent.click(screen.getByRole("button", { name: /find the cuts/i }));
    await waitFor(() => expect(mockedSplitImageGridInWorker.mock.calls.length).toBeGreaterThan(1));
    expect(mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1]).toMatchObject({ autoDetect: true });
  });

  it("switches to dynamic cuts with their own settings and back to the same grid", async () => {
    mockedSplitImageGridInWorker.mockImplementation(async (_file, options) =>
      options.mode === "dynamic"
        ? {
            ...fourSlices,
            mode: "dynamic",
            rects: fourSlices.rects.map((r, i) => ({ ...r, shape: i + 1, speck: i === 3 })),
          }
        : fourSlices,
    );
    render(<App />);
    await uploadSource();
    await waitForCuts();

    fireEvent.click(screen.getByRole("button", { name: "Around each thing" }));
    await waitFor(() =>
      expect(mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1]).toMatchObject({
        autoDetect: false,
        mode: "dynamic",
        spriteCount: 0,
        sprites: { alphaHigh: 64, alphaLow: 2, haloRadius: 6, minStrongPixels: 12 },
      }),
    );
    await waitForCuts();
    expect(screen.getByRole("slider", { name: "How much counts as empty" })).toHaveValue("30");
    expect(screen.queryByRole("spinbutton", { name: "Rows" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Around each thing" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Things" }), {
      target: { value: "2" },
    });
    await waitFor(() =>
      expect(mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1]).toMatchObject({ spriteCount: 2 }),
    );
    await waitForCuts();
    fireEvent.click(screen.getByRole("button", { name: /bring them/i }));
    await waitFor(() =>
      expect(mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1]).toMatchObject({
        includeStrays: true,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "In a grid" }));
    await waitFor(() =>
      expect(mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1]).toMatchObject({
        autoDetect: false,
        cols: 2,
        mode: "grid",
        rows: 2,
      }),
    );
    await waitForCuts();
    expect(screen.getByRole("slider", { name: "How much counts as empty" })).toBeInTheDocument();
  });

  it("renders the empty state when no file is loaded", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: EMPTY_HEADING })).toBeInTheDocument();
    expect(screen.getByLabelText(FILE_INPUT)).toBeInTheDocument();
  });

  it("closes the image with the close button and with Escape", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);
    await uploadSource();
    await waitForCuts();
    expect(screen.getByText(/skip to preview/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /another picture/i }));
    expect(await screen.findByRole("heading", { name: EMPTY_HEADING })).toBeInTheDocument();

    await uploadSource();
    await waitForCuts();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(await screen.findByRole("heading", { name: EMPTY_HEADING })).toBeInTheDocument();
  });

  it("keeps createDefaultSplitOptions aligned with the first worker payload", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);
    render(<App />);
    await uploadSource();
    await waitFor(() => expect(mockedSplitImageGridInWorker).toHaveBeenCalled());
    expect(mockedSplitImageGridInWorker.mock.calls[0]?.[1]).toMatchObject(
      createDefaultSplitOptions({ autoDetect: true }),
    );
  });
});
