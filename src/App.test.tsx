// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { extractDominantColors, splitImageGridInWorker } from "@/services/gridSplitterService";

vi.mock("@gsap/react", () => ({
  useGSAP: (callback: () => void) => callback(),
}));

vi.mock("gsap", () => ({
  default: {
    fromTo: vi.fn(),
    matchMedia: () => ({
      add: (
        _queries: unknown,
        callback: (context: { conditions: { reduceMotion: boolean } }) => void,
      ) => {
        callback({ conditions: { reduceMotion: true } });
      },
      revert: vi.fn(),
    }),
    registerPlugin: vi.fn(),
  },
}));

vi.mock("@/services/gridSplitterService", () => ({
  extractDominantColors: vi.fn(),
  splitImageGridInWorker: vi.fn(),
}));

const mockedExtractDominantColors = vi.mocked(extractDominantColors);
const mockedSplitImageGridInWorker = vi.mocked(splitImageGridInWorker);

const sourceFile = new File(["pixel-grid"], "grid.png", { type: "image/png" });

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
    mockedSplitImageGridInWorker.mockResolvedValue({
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
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText(/arrastra tu imagen o selecciónala/i), {
      target: { files: [sourceFile] },
    });

    await waitFor(() => expect(mockedSplitImageGridInWorker).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.getByText(/output listo para exportar/i)).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /exportar 4 assets/i })).toBeEnabled();
    expect(screen.getByText(/grilla detectada automáticamente: 2×2/i)).toBeInTheDocument();
  });

  it("shows an error toast when processing fails", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockedSplitImageGridInWorker.mockRejectedValue(new Error("boom"));

    render(<App />);

    fireEvent.change(screen.getByLabelText(/arrastra tu imagen o selecciónala/i), {
      target: { files: [sourceFile] },
    });

    await waitFor(() => {
      expect(screen.getByText(/hubo un problema al procesar la imagen/i)).toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
  });

  it("renders the hero landing page when no file is loaded", () => {
    render(<App />);
    expect(screen.getByText(/grid splitter studio/i)).toBeInTheDocument();
    expect(screen.getByText(/arrastra tu imagen o selecciónala/i)).toBeInTheDocument();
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
    fireEvent.change(screen.getByLabelText(/arrastra tu imagen o selecciónala/i), {
      target: { files: [sourceFile] },
    });

    await waitFor(() =>
      expect(screen.getByText(/output listo para exportar/i)).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByTitle("Cerrar imagen"));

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
    fireEvent.change(screen.getByLabelText(/arrastra tu imagen o selecciónala/i), {
      target: { files: [sourceFile] },
    });

    await waitFor(() =>
      expect(screen.getByText(/output listo para exportar/i)).toBeInTheDocument(),
    );

    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => {
      expect(screen.getByText(/grid splitter studio/i)).toBeInTheDocument();
    });
  });

  it("displays the skip-to-content link in workspace view", async () => {
    mockedSplitImageGridInWorker.mockResolvedValue({ images: [] });

    render(<App />);
    fireEvent.change(screen.getByLabelText(/arrastra tu imagen o selecciónala/i), {
      target: { files: [sourceFile] },
    });

    await waitFor(() => expect(screen.getByText(/saltar a la vista previa/i)).toBeInTheDocument());
  });
});
