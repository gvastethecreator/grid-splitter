// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { extractDominantColors, splitImageGridInWorker } from "@/services/gridSplitterService";
import { createDefaultSplitOptions } from "@/lib/splitOptions";

vi.mock("@/services/gridSplitterService", () => ({
  extractDominantColors: vi.fn(),
  splitImageGridInWorker: vi.fn(),
}));

const mockedExtractDominantColors = vi.mocked(extractDominantColors);
const mockedSplitImageGridInWorker = vi.mocked(splitImageGridInWorker);

const sourceFile = new File(["pixel-grid"], "grid.png", { type: "image/png" });

const fourSlices = {
  detectedLayout: { cols: 2, rows: 2 },
  images: [
    {
      dataUrl: "blob:asset-1",
      height: 200,
      id: 0,
      originalIndex: 0,
      reductionPercentage: 12,
      width: 200,
    },
    {
      dataUrl: "blob:asset-2",
      height: 200,
      id: 1,
      originalIndex: 1,
      reductionPercentage: 0,
      width: 200,
    },
    {
      dataUrl: "blob:asset-3",
      height: 200,
      id: 2,
      originalIndex: 2,
      reductionPercentage: 8,
      width: 200,
    },
    {
      dataUrl: "blob:asset-4",
      height: 200,
      id: 3,
      originalIndex: 3,
      reductionPercentage: 4,
      width: 200,
    },
  ],
};

const uploadSource = async () => {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(/drop an image here or choose a file/i), {
      target: { files: [sourceFile] },
    });
    await Promise.resolve();
  });
};

beforeAll(() => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-image");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

  class MockImage {
    naturalHeight = 1080;
    naturalWidth = 1080;
    onerror: null | (() => void) = null;
    onload: null | (() => void) = null;

    set src(_value: string) {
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
  mockedExtractDominantColors.mockReturnValue(["#00ff00", "#ffffff"]);
  mockedSplitImageGridInWorker.mockReset();
});

describe("App", () => {
  it("processes an uploaded image and renders the workspace", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);

    render(<App />);
    await uploadSource();

    await waitFor(() => expect(mockedSplitImageGridInWorker).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.getByText(/output ready to export/i)).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /export 4 assets/i })).toBeEnabled();
    expect(screen.getByText(/grid detected automatically: 2×2/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /detect grid/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /close image/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /enable chroma key/i }));
    expect(screen.getByRole("textbox", { name: /chroma key target color/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /use #00ff00 as chroma key color/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sample color from canvas/i })).toBeInTheDocument();
    expect(screen.getByText(/esc closes the image/i)).toBeInTheDocument();
  });

  it("does not run a second worker job after auto-detect settles", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);

    render(<App />);
    await uploadSource();

    await waitFor(() => {
      expect(screen.getByText(/output ready to export/i)).toBeInTheDocument();
    });

    const callsAfterReady = mockedSplitImageGridInWorker.mock.calls.length;
    expect(callsAfterReady).toBe(1);
    expect(mockedSplitImageGridInWorker.mock.calls[0]?.[1]).toMatchObject({ autoDetect: true });

    await new Promise((resolve) => {
      window.setTimeout(resolve, 400);
    });

    expect(mockedSplitImageGridInWorker.mock.calls.length).toBe(1);
  });

  it("shows processing copy until the worker resolves", async () => {
    let resolveProcess: ((value: typeof fourSlices) => void) | undefined;
    mockedSplitImageGridInWorker.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProcess = resolve;
        }),
    );

    render(<App />);
    await uploadSource();

    await waitFor(() => {
      expect(screen.getByText(/processing slices/i)).toBeInTheDocument();
    });

    resolveProcess?.(fourSlices);

    await waitFor(() => {
      expect(screen.getByText(/output ready to export/i)).toBeInTheDocument();
    });
  });

  it("shows an error toast when processing fails and retries from the workspace", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockedSplitImageGridInWorker.mockRejectedValueOnce(new Error("boom"));
    mockedSplitImageGridInWorker.mockResolvedValueOnce({
      images: [
        {
          dataUrl: "blob:retry",
          height: 64,
          id: 0,
          originalIndex: 0,
          reductionPercentage: 0,
          width: 64,
        },
      ],
    });

    render(<App />);
    await uploadSource();

    await waitFor(() => {
      expect(screen.getByText(/the image could not be processed/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/processing failed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /retry processing/i }));

    await waitFor(() => {
      expect(screen.getByText(/output ready to export/i)).toBeInTheDocument();
    });
    expect(mockedSplitImageGridInWorker).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
  });

  it("re-runs auto-detect from the grid control", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue(fourSlices);

    render(<App />);
    await uploadSource();

    await waitFor(() => {
      expect(screen.getByText(/output ready to export/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /detect grid/i }));

    await waitFor(() => {
      expect(mockedSplitImageGridInWorker.mock.calls.length).toBeGreaterThan(1);
    });

    const lastOptions = mockedSplitImageGridInWorker.mock.calls.at(-1)?.[1];
    expect(lastOptions).toMatchObject({ autoDetect: true });
  });

  it("renders the hero landing page when no file is loaded", () => {
    render(<App />);
    expect(screen.getByText(/grid splitter studio/i)).toBeInTheDocument();
    expect(screen.getByText(/drop an image here or choose a file/i)).toBeInTheDocument();
  });

  it("resets state when clicking the close button", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue({
      detectedLayout: { cols: 2, rows: 2 },
      images: [
        {
          dataUrl: "blob:a1",
          height: 64,
          id: 0,
          originalIndex: 0,
          reductionPercentage: 0,
          width: 64,
        },
      ],
    });

    render(<App />);
    await uploadSource();

    await waitFor(() => expect(screen.getByText(/output ready to export/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /close image/i }));

    await waitFor(() => {
      expect(screen.getByText(/grid splitter studio/i)).toBeInTheDocument();
    });
  });

  it("closes the workspace via Escape key", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue({
      images: [
        {
          dataUrl: "blob:a1",
          height: 64,
          id: 0,
          originalIndex: 0,
          reductionPercentage: 0,
          width: 64,
        },
      ],
    });

    render(<App />);
    await uploadSource();

    await waitFor(() => expect(screen.getByText(/output ready to export/i)).toBeInTheDocument());

    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => {
      expect(screen.getByText(/grid splitter studio/i)).toBeInTheDocument();
    });
  });

  it("displays the skip-to-content link in workspace view", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue({ images: [] });

    render(<App />);
    await uploadSource();

    await waitFor(() => expect(screen.getByText(/skip to preview/i)).toBeInTheDocument());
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
