import {
  Download,
  Eraser,
  Grid3X3,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Palette,
  Pipette,
  RotateCcw,
  Scissors,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from "react";

import { HeroLanding } from "@/components/HeroLanding";
import { PreviewStage } from "@/components/PreviewStage";
import { WorkbenchHeader } from "@/components/WorkbenchHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SliderControl } from "@/components/ui/SliderControl";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { Toggle } from "@/components/ui/Toggle";
import { PALETTE_PRESETS } from "@/config/palettePresets";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useToasts } from "@/hooks/useToasts";
import { normalizeHexColor, rgbToHex } from "@/lib/colors";
import { createSliceFileName, downloadDataUrl } from "@/lib/download";
import { formatFileSize } from "@/lib/files";
import { getAssetCount } from "@/lib/grid";
import { extractDominantColors } from "@/lib/palette";
import {
  DEFAULT_BG_COLOR,
  DEFAULT_COLS,
  DEFAULT_ROWS,
  PROCESS_DEBOUNCE_MS,
  shouldSkipAutoDetectFollowUp,
} from "@/lib/splitOptions";
import { splitImageGridInWorker } from "@/services/gridSplitterService";
import { ProcessingStatus, type ProcessedImage, type SplitOptions } from "@/types";

const revokeSliceUrls = (images: ProcessedImage[]) => {
  for (const image of images) {
    if (image.dataUrl.startsWith("blob:")) {
      URL.revokeObjectURL(image.dataUrl);
    }
  }
};

const App = () => {
  const shellRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const processingRevisionRef = useRef(0);
  const skipNextProcessRef = useRef(false);

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [slices, setSlices] = useState<ProcessedImage[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);

  const [threshold, setThreshold] = useState(30);
  const [padding, setPadding] = useState(0);
  const [rows, setRows] = useState(DEFAULT_ROWS);
  const [cols, setCols] = useState(DEFAULT_COLS);
  const [shouldAutoDetect, setShouldAutoDetect] = useState(true);

  const [bgRemoveEnabled, setBgRemoveEnabled] = useState(false);
  const [bgRemoveColor, setBgRemoveColor] = useState(DEFAULT_BG_COLOR);
  const [bgRemoveTolerance, setBgRemoveTolerance] = useState(25);
  const [bgRemoveSmoothness, setBgRemoveSmoothness] = useState(15);
  const [bgRemoveSpill, setBgRemoveSpill] = useState(20);

  const [pixelSnappingEnabled, setPixelSnappingEnabled] = useState(false);
  const [pixelSnappingSize, setPixelSnappingSize] = useState(64);
  const [pixelSnappingQuantize, setPixelSnappingQuantize] = useState(true);
  const [pixelSnappingColors, setPixelSnappingColors] = useState(16);
  const [pixelSnappingPalette, setPixelSnappingPalette] = useState<string[] | undefined>(undefined);
  const [selectedPaletteName, setSelectedPaletteName] = useState("Auto");

  const [imagePalette, setImagePalette] = useState<string[]>([]);
  const [isPickingColor, setIsPickingColor] = useState(false);

  const { addToast, toasts } = useToasts();

  const processingOptions = useMemo<SplitOptions>(
    () => ({
      autoDetect: shouldAutoDetect,
      bgRemoveColor,
      bgRemoveEnabled,
      bgRemoveSmoothness,
      bgRemoveSpill,
      bgRemoveTolerance,
      cols,
      padding,
      pixelSnappingColors,
      pixelSnappingEnabled,
      pixelSnappingPalette,
      pixelSnappingQuantize,
      pixelSnappingSize,
      rows,
      threshold,
    }),
    [
      bgRemoveColor,
      bgRemoveEnabled,
      bgRemoveSmoothness,
      bgRemoveSpill,
      bgRemoveTolerance,
      cols,
      padding,
      pixelSnappingColors,
      pixelSnappingEnabled,
      pixelSnappingPalette,
      pixelSnappingQuantize,
      pixelSnappingSize,
      rows,
      shouldAutoDetect,
      threshold,
    ],
  );

  useEffect(() => {
    const root = shellRef.current;
    if (!root) {
      return;
    }

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = reduceMotion ? 0 : 550;
    const targets = originalFile
      ? [
          ...root.querySelectorAll<HTMLElement>('[data-animate="sidebar"]'),
          ...root.querySelectorAll<HTMLElement>('[data-animate="preview"]'),
        ]
      : heroRef.current
        ? [heroRef.current]
        : [];
    const animations = targets.flatMap((element, index) => {
      if (typeof element.animate !== "function") {
        return [];
      }

      const isPreview = element.dataset.animate === "preview";
      const isSidebar = element.dataset.animate === "sidebar";
      const translate = isPreview ? 20 : isSidebar ? -20 : 0;
      return [
        element.animate(
          [
            { opacity: 0, transform: `translate(${translate}px, ${translate ? 0 : 16}px)` },
            { opacity: 1, transform: "translate(0, 0)" },
          ],
          {
            delay: reduceMotion ? 0 : index * 40,
            duration,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both",
          },
        ),
      ];
    });

    return () => animations.forEach((animation) => animation.cancel());
  }, [originalFile]);

  useEffect(() => {
    if (!originalFile) {
      setSourceImage(null);
      setImagePalette([]);
      return;
    }

    let active = true;
    const image = new Image();
    const objectUrl = URL.createObjectURL(originalFile);

    image.onload = () => {
      if (!active) {
        return;
      }

      setSourceImage(image);
      setImagePalette(extractDominantColors(image));
    };

    image.onerror = () => {
      if (!active) {
        return;
      }

      setStatus(ProcessingStatus.ERROR);
      addToast("error", "The selected image could not be loaded.");
    };

    image.src = objectUrl;
    setBgRemoveEnabled(false);
    setPadding(0);
    setShouldAutoDetect(true);

    return () => {
      active = false;
      URL.revokeObjectURL(objectUrl);
    };
  }, [addToast, originalFile]);

  useEffect(() => {
    if (!sourceImage || !canvasRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    canvas.width = sourceImage.naturalWidth;
    canvas.height = sourceImage.naturalHeight;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(sourceImage, 0, 0);
  }, [sourceImage]);

  useEffect(
    () => () => {
      revokeSliceUrls(slices);
    },
    [slices],
  );

  const processImage = useCallback(async () => {
    if (!originalFile) {
      return;
    }

    const revision = ++processingRevisionRef.current;
    setStatus(ProcessingStatus.PROCESSING);

    try {
      const result = await splitImageGridInWorker(originalFile, processingOptions);
      if (revision !== processingRevisionRef.current) {
        revokeSliceUrls(result.images);
        return;
      }
      setSlices((current) => {
        revokeSliceUrls(current);
        return result.images;
      });

      if (shouldSkipAutoDetectFollowUp(processingOptions.autoDetect ?? false)) {
        skipNextProcessRef.current = true;
        if (result.detectedLayout) {
          if (result.detectedLayout.rows !== rows || result.detectedLayout.cols !== cols) {
            setRows(result.detectedLayout.rows);
            setCols(result.detectedLayout.cols);
            addToast(
              "magic",
              `Grid detected automatically: ${result.detectedLayout.rows}×${result.detectedLayout.cols}.`,
            );
          }
        }
        setShouldAutoDetect(false);
      }

      setStatus(ProcessingStatus.COMPLETED);
    } catch (error) {
      if (revision !== processingRevisionRef.current) {
        return;
      }
      console.error(error);
      setStatus(ProcessingStatus.ERROR);
      addToast("error", "The image could not be processed.");
    }
  }, [addToast, cols, originalFile, processingOptions, rows]);

  useEffect(() => {
    if (!originalFile) {
      return;
    }

    if (skipNextProcessRef.current) {
      skipNextProcessRef.current = false;
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void processImage();
    }, PROCESS_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
      processingRevisionRef.current += 1;
    };
  }, [originalFile, processImage]);

  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>) => {
    if (!isPickingColor || !canvasRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor((event.clientX - rect.left) * scaleX);
    const y = Math.floor((event.clientY - rect.top) * scaleY);
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    const pixel = context.getImageData(x, y, 1, 1).data;
    const pickedColor = rgbToHex(pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0);
    setBgRemoveColor(pickedColor);
    setBgRemoveEnabled(true);
    setIsPickingColor(false);
    addToast("success", `Color sampled: ${pickedColor}.`);
  };

  const handlePaletteSelect = (paletteName: string, colors: string[]) => {
    setSelectedPaletteName(paletteName);

    if (paletteName === "Auto") {
      setPixelSnappingPalette(undefined);
      setPixelSnappingQuantize(true);
      return;
    }

    setPixelSnappingPalette(colors);
    setPixelSnappingQuantize(false);
  };

  const handleManualGridChange = (setter: (value: number) => void, value: number) => {
    setter(value);
    setShouldAutoDetect(false);
  };

  const handleDownload = useCallback((dataUrl: string, index: number) => {
    downloadDataUrl(dataUrl, createSliceFileName(index));
  }, []);

  const handleDownloadAll = useCallback(() => {
    if (slices.length === 0) {
      return;
    }

    addToast("info", `Preparing ${slices.length} assets for download.`);
    slices.forEach((slice, index) => {
      window.setTimeout(() => {
        handleDownload(slice.dataUrl, slice.id);
      }, index * 120);
    });
  }, [addToast, handleDownload, slices]);

  const handleColorInput = (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value.trim();
    if (/^#?[0-9A-Fa-f]{0,6}$/.test(rawValue)) {
      setBgRemoveColor(normalizeHexColor(rawValue || "#000000"));
    }
  };

  const resetState = useCallback(() => {
    processingRevisionRef.current += 1;
    skipNextProcessRef.current = false;
    setOriginalFile(null);
    setSourceImage(null);
    setStatus(ProcessingStatus.IDLE);
    setImagePalette([]);
    setSlices((current) => {
      revokeSliceUrls(current);
      return [];
    });
    setRows(DEFAULT_ROWS);
    setCols(DEFAULT_COLS);
    setThreshold(30);
    setPadding(0);
    setShouldAutoDetect(true);
    setBgRemoveEnabled(false);
    setBgRemoveColor(DEFAULT_BG_COLOR);
    setBgRemoveTolerance(25);
    setBgRemoveSmoothness(15);
    setBgRemoveSpill(20);
    setPixelSnappingEnabled(false);
    setPixelSnappingSize(64);
    setPixelSnappingQuantize(true);
    setPixelSnappingColors(16);
    setPixelSnappingPalette(undefined);
    setSelectedPaletteName("Auto");
    setIsPickingColor(false);
  }, []);

  const handleEscape = useCallback(() => {
    if (isPickingColor) {
      setIsPickingColor(false);
      return;
    }

    if (originalFile) {
      resetState();
    }
  }, [isPickingColor, originalFile, resetState]);

  const handleExportShortcut = useCallback(() => {
    if (originalFile) {
      handleDownloadAll();
    }
  }, [handleDownloadAll, originalFile]);

  useKeyboardShortcuts({ onEscape: handleEscape, onExport: handleExportShortcut });

  const handleRetry = () => {
    skipNextProcessRef.current = false;
    void processImage();
  };

  const handleRedetect = () => {
    skipNextProcessRef.current = false;
    setShouldAutoDetect(true);
  };

  const statusLabel =
    status === ProcessingStatus.COMPLETED
      ? "Ready"
      : status === ProcessingStatus.PROCESSING
        ? "Processing"
        : status === ProcessingStatus.ERROR
          ? "Error"
          : "Waiting";

  const assetCount = getAssetCount(rows, cols);
  const fileDimensions = sourceImage
    ? `${sourceImage.naturalWidth} × ${sourceImage.naturalHeight} px`
    : "No image";
  const selectedPalettePreview =
    selectedPaletteName === "Auto" ? imagePalette : (pixelSnappingPalette ?? []);

  if (!originalFile) {
    return (
      <div className="app-shell flex items-center justify-center px-6 py-12" ref={shellRef}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ToastViewport toasts={toasts} />
        <HeroLanding
          heroRef={heroRef}
          onImageSelected={setOriginalFile}
          onInvalidFile={(reason) => addToast("error", reason)}
        />
      </div>
    );
  }

  return (
    <div className="app-shell" ref={shellRef}>
      <a className="skip-link" href="#preview-section">
        Skip to preview
      </a>
      <ToastViewport toasts={toasts} />

      <WorkbenchHeader
        fileName={originalFile.name}
        onClose={resetState}
        status={status}
        statusLabel={statusLabel}
      />

      <main className="mx-auto flex max-w-[1800px] flex-col gap-6 px-6 py-6 xl:flex-row xl:px-8">
        <aside
          aria-label="Settings"
          className="w-full max-w-[420px] shrink-0 xl:sticky xl:top-24 xl:h-[calc(100vh-7rem)]"
          data-animate="sidebar"
        >
          <div className="surface-panel flex h-full flex-col overflow-hidden rounded-[28px]">
            <div className="custom-scrollbar flex-1 space-y-8 overflow-y-auto px-5 py-5 md:px-6 md:py-6">
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <SectionHeader icon={ImageIcon} label="Source" />
                  {isPickingColor ? (
                    <span className="metric-pill rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-text-primary)]">
                      Pixel Pick
                    </span>
                  ) : null}
                </div>

                <div className="surface-card overflow-hidden rounded-3xl p-3">
                  <div className="checkerboard overflow-hidden rounded-2xl border border-[var(--color-border-soft)]">
                    <canvas
                      className={`max-h-[320px] w-full object-contain ${isPickingColor ? "cursor-crosshair" : "cursor-default"}`}
                      onClick={handleCanvasClick}
                      ref={canvasRef}
                      style={{ imageRendering: pixelSnappingEnabled ? "pixelated" : "auto" }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="metric-pill rounded-2xl px-3 py-2 text-xs">
                      {fileDimensions}
                    </div>
                    <div className="metric-pill rounded-2xl px-3 py-2 text-xs text-right">
                      {formatFileSize(originalFile.size)}
                    </div>
                  </div>
                </div>
              </section>

              <section>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <SectionHeader icon={Grid3X3} label="Grid" />
                  <button
                    className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-text-secondary)] transition hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
                    onClick={handleRedetect}
                    type="button"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Detect grid
                  </button>
                </div>
                <div className="control-card rounded-3xl p-5">
                  <SliderControl
                    label="Rows"
                    max={6}
                    min={1}
                    onChange={(value) => handleManualGridChange(setRows, value)}
                    value={rows}
                  />
                  <SliderControl
                    label="Columns"
                    max={6}
                    min={1}
                    onChange={(value) => handleManualGridChange(setCols, value)}
                    value={cols}
                  />
                </div>
              </section>

              <section>
                <SectionHeader icon={Scissors} label="Processing" />
                <div className="control-card rounded-3xl p-5">
                  <SliderControl
                    label="Auto Crop"
                    max={100}
                    min={0}
                    onChange={setThreshold}
                    suffix="%"
                    value={threshold}
                  />
                  <SliderControl
                    label="Padding"
                    max={100}
                    min={0}
                    onChange={setPadding}
                    suffix="px"
                    value={padding}
                  />
                </div>
              </section>

              <section>
                <div className="mb-4 flex items-center justify-between">
                  <SectionHeader icon={Monitor} label="Pixel Snapping" />
                  <Toggle
                    checked={pixelSnappingEnabled}
                    label="Enable Pixel Snapping"
                    onChange={setPixelSnappingEnabled}
                  />
                </div>

                {pixelSnappingEnabled ? (
                  <div className="control-card rounded-3xl p-5">
                    <SliderControl
                      label="Resolution"
                      max={1024}
                      min={16}
                      onChange={setPixelSnappingSize}
                      suffix="px"
                      value={pixelSnappingSize}
                    />

                    <div className="mt-6 border-t border-[var(--color-border-soft)] pt-5">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                        <Palette className="h-3.5 w-3.5" />
                        <span>Palettes</span>
                      </div>

                      <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto pr-1">
                        {PALETTE_PRESETS.map((preset) => (
                          <button
                            aria-label={`Select ${preset.name} palette`}
                            className={`rounded-2xl border p-2 text-center transition ${
                              selectedPaletteName === preset.name
                                ? "border-[var(--color-border-strong)] bg-[var(--color-surface-strong)]"
                                : "border-[var(--color-border-soft)] bg-[var(--color-surface-panel)] hover:border-[var(--color-border-strong)]"
                            }`}
                            key={preset.name}
                            onClick={() => handlePaletteSelect(preset.name, preset.colors)}
                            type="button"
                          >
                            <div className="mb-2 grid aspect-square w-full grid-cols-2 overflow-hidden rounded-xl border border-[var(--color-border-soft)]">
                              {preset.name === "Auto" ? (
                                <div className="col-span-2 flex h-full items-center justify-center bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.22))]">
                                  <Sparkles className="h-4 w-4 text-[var(--color-accent)]" />
                                </div>
                              ) : (
                                preset.colors
                                  .slice(0, 4)
                                  .map((color) => (
                                    <div key={color} style={{ backgroundColor: color }} />
                                  ))
                              )}
                            </div>
                            <span className="block truncate text-[10px] font-medium text-[var(--color-text-secondary)]">
                              {preset.name}
                            </span>
                          </button>
                        ))}
                      </div>

                      {selectedPaletteName === "Auto" ? (
                        <div className="mt-5 space-y-4 border-t border-[var(--color-border-soft)] pt-5">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-[var(--color-text-secondary)]">
                              Automatic quantization
                            </span>
                            <Toggle
                              checked={pixelSnappingQuantize}
                              label="Automatic quantization"
                              onChange={setPixelSnappingQuantize}
                            />
                          </div>
                          {pixelSnappingQuantize ? (
                            <SliderControl
                              label="Maximum colors"
                              max={256}
                              min={2}
                              onChange={setPixelSnappingColors}
                              value={pixelSnappingColors}
                            />
                          ) : null}
                        </div>
                      ) : null}

                      {selectedPalettePreview.length > 0 ? (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {selectedPalettePreview.slice(0, 8).map((color) => (
                            <span
                              className="h-7 w-7 rounded-full border border-white/10"
                              key={color}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </section>

              <section>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <SectionHeader icon={Eraser} label="Chroma Key" />
                  <div className="flex items-center gap-3">
                    <button
                      aria-label="Sample color from canvas"
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition ${
                        isPickingColor
                          ? "border-[var(--color-accent-strong)] bg-[var(--color-accent)] text-black"
                          : "border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                      }`}
                      onClick={() => {
                        setIsPickingColor((current) => !current);
                        if (!bgRemoveEnabled && !isPickingColor) {
                          setBgRemoveEnabled(true);
                        }
                      }}
                      title="Sample color from canvas"
                      type="button"
                    >
                      <Pipette className="h-4 w-4" />
                    </button>
                    <Toggle
                      checked={bgRemoveEnabled}
                      label="Enable chroma key"
                      onChange={setBgRemoveEnabled}
                    />
                  </div>
                </div>

                {bgRemoveEnabled ? (
                  <div className="control-card rounded-3xl p-5">
                    <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-panel)] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                          Target color
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                          Use the picker or enter a HEX value.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 rounded-full border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-3 py-2">
                        <span className="font-mono text-sm text-[var(--color-text-secondary)]">
                          #
                        </span>
                        <input
                          aria-label="Chroma key target color"
                          className="w-20 bg-transparent font-mono text-sm uppercase text-[var(--color-text-primary)] outline-none"
                          maxLength={7}
                          onChange={handleColorInput}
                          type="text"
                          value={bgRemoveColor.replace("#", "")}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-white/10"
                          style={{ backgroundColor: bgRemoveColor }}
                        />
                      </div>
                    </div>

                    {imagePalette.length > 0 ? (
                      <div className="mb-5">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                          Detected palette
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {imagePalette.map((color) => (
                            <button
                              aria-label={`Use ${color.toUpperCase()} as chroma key color`}
                              className={`h-8 w-8 rounded-full border transition ${
                                bgRemoveColor.toLowerCase() === color.toLowerCase()
                                  ? "scale-110 border-[var(--color-accent-strong)]"
                                  : "border-white/10 hover:scale-105"
                              }`}
                              key={color}
                              onClick={() => setBgRemoveColor(color)}
                              style={{ backgroundColor: color }}
                              type="button"
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <SliderControl
                      label="Tolerance"
                      max={100}
                      min={0}
                      onChange={setBgRemoveTolerance}
                      suffix="%"
                      value={bgRemoveTolerance}
                    />
                    <SliderControl
                      label="Smoothing"
                      max={100}
                      min={0}
                      onChange={setBgRemoveSmoothness}
                      suffix="%"
                      value={bgRemoveSmoothness}
                    />
                    <SliderControl
                      label="Spill removal"
                      max={100}
                      min={0}
                      onChange={setBgRemoveSpill}
                      suffix="%"
                      value={bgRemoveSpill}
                    />
                  </div>
                ) : null}
              </section>
            </div>

            <div className="space-y-3 border-t border-[var(--color-border-soft)] p-5 md:p-6">
              {status === ProcessingStatus.ERROR ? (
                <button
                  className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--color-text-primary)] transition hover:border-[var(--color-border-strong)]"
                  onClick={handleRetry}
                  type="button"
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry processing
                </button>
              ) : null}
              <button
                className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-[var(--color-border-soft)] bg-[linear-gradient(180deg,#f4f4f5,#d9dae0)] px-5 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-black transition hover:translate-y-[-1px] hover:shadow-[var(--shadow-soft)] disabled:cursor-not-allowed disabled:opacity-40"
                disabled={status !== ProcessingStatus.COMPLETED || slices.length === 0}
                onClick={handleDownloadAll}
                type="button"
              >
                {status === ProcessingStatus.PROCESSING ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
                Export {slices.length} assets
              </button>
            </div>
          </div>
        </aside>

        <PreviewStage
          assetCount={assetCount}
          cols={cols}
          onDownloadSlice={handleDownload}
          pixelSnappingEnabled={pixelSnappingEnabled}
          rows={rows}
          selectedPaletteName={selectedPaletteName}
          slices={slices}
          status={status}
        />
      </main>
    </div>
  );
};

export default App;
