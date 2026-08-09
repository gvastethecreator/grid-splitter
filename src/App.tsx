import {
  AlertCircle,
  Download,
  Eraser,
  Grid3X3,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Maximize2,
  Monitor,
  Palette,
  Pipette,
  Scissors,
  Sparkles,
  Wand2,
  X,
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

import { ImageUploader } from "@/components/ImageUploader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SliderControl } from "@/components/ui/SliderControl";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { Toggle } from "@/components/ui/Toggle";
import { PALETTE_PRESETS } from "@/config/palettePresets";
import { useToasts } from "@/hooks/useToasts";
import { normalizeHexColor, rgbToHex } from "@/lib/colors";
import { createSliceFileName, downloadDataUrl } from "@/lib/download";
import { formatFileSize } from "@/lib/files";
import { getAssetCount } from "@/lib/grid";
import { extractDominantColors, splitImageGridInWorker } from "@/services/gridSplitterService";
import { ProcessingStatus, type ProcessedImage, type SplitOptions } from "@/types";

const DEFAULT_ROWS = 3;
const DEFAULT_COLS = 3;
const DEFAULT_BG_COLOR = "#00ff00";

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

  /* ── Keyboard shortcuts ── */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isPickingColor) {
          setIsPickingColor(false);
          return;
        }

        if (originalFile) {
          resetState();
        }
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "e" && originalFile) {
        event.preventDefault();
        handleDownloadAll();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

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
          ...root.querySelectorAll<HTMLElement>('[data-animate="card"]'),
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
  }, [originalFile, slices.length]);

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
      addToast("error", "No se pudo cargar la imagen seleccionada.");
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

      if (processingOptions.autoDetect && result.detectedLayout) {
        if (result.detectedLayout.rows !== rows || result.detectedLayout.cols !== cols) {
          setRows(result.detectedLayout.rows);
          setCols(result.detectedLayout.cols);
          addToast(
            "magic",
            `Grilla detectada automáticamente: ${result.detectedLayout.rows}×${result.detectedLayout.cols}.`,
          );
        }
        setShouldAutoDetect(false);
      } else if (processingOptions.autoDetect) {
        setShouldAutoDetect(false);
      }

      setStatus(ProcessingStatus.COMPLETED);
    } catch (error) {
      if (revision !== processingRevisionRef.current) {
        return;
      }
      console.error(error);
      setStatus(ProcessingStatus.ERROR);
      addToast("error", "Hubo un problema al procesar la imagen.");
    }
  }, [addToast, cols, originalFile, processingOptions, rows]);

  useEffect(() => {
    if (!originalFile) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void processImage();
    }, 140);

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
    addToast("success", `Color capturado: ${pickedColor}.`);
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

  const handleDownload = (dataUrl: string, index: number) => {
    downloadDataUrl(dataUrl, createSliceFileName(index));
  };

  const handleDownloadAll = () => {
    if (slices.length === 0) {
      return;
    }

    addToast("info", `Preparando ${slices.length} assets para descargar.`);
    slices.forEach((slice, index) => {
      window.setTimeout(() => {
        handleDownload(slice.dataUrl, slice.id);
      }, index * 120);
    });
  };

  const handleColorInput = (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value.trim();
    if (/^#?[0-9A-Fa-f]{0,6}$/.test(rawValue)) {
      setBgRemoveColor(normalizeHexColor(rawValue || "#000000"));
    }
  };

  const resetState = () => {
    processingRevisionRef.current += 1;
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
  };

  const statusLabel =
    status === ProcessingStatus.COMPLETED
      ? "Listo"
      : status === ProcessingStatus.PROCESSING
        ? "Procesando"
        : status === ProcessingStatus.ERROR
          ? "Con error"
          : "En espera";

  const assetCount = getAssetCount(rows, cols);
  const fileDimensions = sourceImage
    ? `${sourceImage.naturalWidth} × ${sourceImage.naturalHeight} px`
    : "Sin imagen";
  const selectedPalettePreview =
    selectedPaletteName === "Auto" ? imagePalette : (pixelSnappingPalette ?? []);

  if (!originalFile) {
    return (
      <div className="app-shell flex items-center justify-center px-6 py-12" ref={shellRef}>
        <a className="skip-link" href="#main-content">
          Saltar al contenido
        </a>
        <ToastViewport toasts={toasts} />
        <div className="hero-glow mx-auto w-full max-w-4xl" id="main-content" ref={heroRef}>
          <div className="surface-panel rounded-[32px] px-8 py-10 md:px-14 md:py-14">
            <div className="mb-10 flex flex-col gap-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] shadow-[var(--shadow-soft)]">
                <LayoutGrid className="h-8 w-8 text-[var(--color-accent)]" />
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-text-muted)]">
                  Grid Splitter Studio
                </p>
                <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-text-primary)] md:text-5xl">
                  Divide collages en assets limpios, rápidos y listos para exportar.
                </h1>
                <p className="mx-auto max-w-2xl text-sm leading-7 text-[var(--color-text-secondary)] md:text-base">
                  La app detecta la grilla, limpia bordes, permite chroma key y aplica un modo
                  pixel-art sin alterar el diseño base del proyecto. Ahora sí, con toolchain moderno
                  y sin duct tape invisible.
                </p>
              </div>
            </div>

            <ImageUploader
              onImageSelected={setOriginalFile}
              onInvalidFile={(reason) => addToast("error", reason)}
            />

            <div className="mt-8 grid gap-3 text-left md:grid-cols-3">
              {[
                { icon: Grid3X3, label: "Auto-detección", value: "Grillas variables" },
                { icon: Eraser, label: "Chroma Key", value: "Limpieza puntual" },
                { icon: Monitor, label: "Pixel Snapping", value: "Modo retro controlado" },
              ].map(({ icon: Icon, label, value }) => (
                <div className="surface-card fade-up rounded-2xl px-4 py-4" key={label}>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] text-[var(--color-accent)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</p>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell" ref={shellRef}>
      <a className="skip-link" href="#preview-section">
        Saltar a la vista previa
      </a>
      <ToastViewport toasts={toasts} />

      <header
        aria-label="Barra principal"
        className="sticky top-0 z-30 border-b border-[var(--color-border-soft)] bg-[color-mix(in_srgb,var(--color-app-bg)_92%,transparent)] backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-[1800px] items-center justify-between px-6 py-4 xl:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] shadow-[var(--shadow-soft)]">
              <LayoutGrid className="h-5 w-5 text-[var(--color-accent)]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <h1 className="truncate text-sm font-semibold uppercase tracking-[0.22em] text-[var(--color-text-primary)]">
                  Splitter
                </h1>
                <span className="metric-pill hidden rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] md:inline-flex">
                  React 19 · Vite 8
                </span>
              </div>
              <p className="truncate text-sm text-[var(--color-text-secondary)]">
                {originalFile.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-live="polite"
              className="status-pill inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)]"
              role="status"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  status === ProcessingStatus.COMPLETED
                    ? "bg-[var(--color-success)]"
                    : status === ProcessingStatus.PROCESSING
                      ? "animate-pulse bg-[var(--color-accent)]"
                      : status === ProcessingStatus.ERROR
                        ? "bg-[var(--color-error)]"
                        : "bg-white/20"
                }`}
              />
              {statusLabel}
            </span>

            <button
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] transition hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
              onClick={resetState}
              title="Cerrar imagen"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1800px] flex-col gap-6 px-6 py-6 xl:flex-row xl:px-8">
        <aside
          aria-label="Controles de configuración"
          className="w-full max-w-[420px] shrink-0 xl:sticky xl:top-24 xl:h-[calc(100vh-7rem)]"
          data-animate="sidebar"
        >
          <div className="surface-panel flex h-full flex-col overflow-hidden rounded-[28px]">
            <div className="custom-scrollbar flex-1 space-y-8 overflow-y-auto px-5 py-5 md:px-6 md:py-6">
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <SectionHeader icon={ImageIcon} label="Fuente" />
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
                <SectionHeader icon={Grid3X3} label="Grilla" />
                <div className="control-card rounded-3xl p-5">
                  <SliderControl
                    label="Filas"
                    max={6}
                    min={1}
                    onChange={(value) => handleManualGridChange(setRows, value)}
                    value={rows}
                  />
                  <SliderControl
                    label="Columnas"
                    max={6}
                    min={1}
                    onChange={(value) => handleManualGridChange(setCols, value)}
                    value={cols}
                  />
                </div>
              </section>

              <section>
                <SectionHeader icon={Scissors} label="Procesado" />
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
                    label="Activar Pixel Snapping"
                    onChange={setPixelSnappingEnabled}
                  />
                </div>

                {pixelSnappingEnabled ? (
                  <div className="control-card rounded-3xl p-5">
                    <SliderControl
                      label="Resolución"
                      max={1024}
                      min={16}
                      onChange={setPixelSnappingSize}
                      suffix="px"
                      value={pixelSnappingSize}
                    />

                    <div className="mt-6 border-t border-[var(--color-border-soft)] pt-5">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                        <Palette className="h-3.5 w-3.5" />
                        <span>Paletas</span>
                      </div>

                      <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto pr-1">
                        {PALETTE_PRESETS.map((preset) => (
                          <button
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
                              Cuantización automática
                            </span>
                            <Toggle
                              checked={pixelSnappingQuantize}
                              label="Cuantización automática"
                              onChange={setPixelSnappingQuantize}
                            />
                          </div>
                          {pixelSnappingQuantize ? (
                            <SliderControl
                              label="Colores máximos"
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
                      title="Tomar color del canvas"
                      type="button"
                    >
                      <Pipette className="h-4 w-4" />
                    </button>
                    <Toggle
                      checked={bgRemoveEnabled}
                      label="Activar chroma key"
                      onChange={setBgRemoveEnabled}
                    />
                  </div>
                </div>

                {bgRemoveEnabled ? (
                  <div className="control-card rounded-3xl p-5">
                    <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-panel)] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                          Color objetivo
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                          Usa el picker o escribe el valor HEX.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 rounded-full border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-3 py-2">
                        <span className="font-mono text-sm text-[var(--color-text-secondary)]">
                          #
                        </span>
                        <input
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
                          Paleta detectada
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {imagePalette.map((color) => (
                            <button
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
                      label="Tolerancia"
                      max={100}
                      min={0}
                      onChange={setBgRemoveTolerance}
                      suffix="%"
                      value={bgRemoveTolerance}
                    />
                    <SliderControl
                      label="Suavizado"
                      max={100}
                      min={0}
                      onChange={setBgRemoveSmoothness}
                      suffix="%"
                      value={bgRemoveSmoothness}
                    />
                    <SliderControl
                      label="Eliminar spill"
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

            <div className="border-t border-[var(--color-border-soft)] p-5 md:p-6">
              <button
                className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-[var(--color-border-soft)] bg-[linear-gradient(180deg,#f4f4f5,#d9dae0)] px-5 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-black transition hover:translate-y-[-1px] hover:shadow-[var(--shadow-soft)] disabled:cursor-not-allowed disabled:opacity-40"
                disabled={status !== ProcessingStatus.COMPLETED}
                onClick={handleDownloadAll}
                type="button"
              >
                {status === ProcessingStatus.PROCESSING ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
                Exportar {assetCount} assets
              </button>
            </div>
          </div>
        </aside>

        <section
          aria-label="Vista previa de assets"
          className="min-h-[60vh] flex-1"
          data-animate="preview"
          id="preview-section"
        >
          <div className="surface-panel h-full rounded-[28px] p-5 md:p-6">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <SectionHeader icon={LayoutGrid} label="Vista previa" />
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
                  Output listo para exportar
                </h2>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Cada tarjeta descarga su asset individual. El lote completo también deja log al
                  ejecutar scripts del proyecto.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="metric-pill rounded-full px-3 py-2 text-xs font-medium">
                  {slices.length} assets
                </span>
                <span className="metric-pill rounded-full px-3 py-2 text-xs font-medium">
                  {rows} × {cols}
                </span>
                <span className="metric-pill rounded-full px-3 py-2 text-xs font-medium">
                  {selectedPaletteName}
                </span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <div
                  className="grid gap-4"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                  {slices.length > 0
                    ? slices.map((slice) => (
                        <button
                          className="preview-card group relative aspect-square overflow-hidden rounded-3xl p-3 text-left transition hover:-translate-y-1"
                          data-animate="card"
                          key={slice.id}
                          onClick={() => handleDownload(slice.dataUrl, slice.id)}
                          type="button"
                        >
                          <div className="checkerboard flex h-full items-center justify-center overflow-hidden rounded-[22px] border border-[var(--color-border-soft)]">
                            <img
                              alt={`Slice ${slice.id + 1}`}
                              className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
                              src={slice.dataUrl}
                              style={{
                                imageRendering: pixelSnappingEnabled ? "pixelated" : "auto",
                              }}
                            />
                          </div>

                          <span className="absolute left-5 top-5 rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur">
                            #{slice.id + 1}
                          </span>

                          <div className="absolute bottom-5 right-5 flex flex-col items-end gap-2">
                            <span className="rounded-full border border-white/10 bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur">
                              <Maximize2 className="mr-1 inline h-3 w-3" />
                              {slice.width} × {slice.height}
                            </span>
                            {slice.reductionPercentage > 0 ? (
                              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-black">
                                <Scissors className="mr-1 inline h-3 w-3" />-
                                {slice.reductionPercentage}%
                              </span>
                            ) : null}
                          </div>
                        </button>
                      ))
                    : Array.from({ length: assetCount }).map((_, index) => (
                        <div
                          className="preview-card flex aspect-square items-center justify-center rounded-3xl border border-dashed border-[var(--color-border-soft)] text-[var(--color-text-muted)]"
                          key={`placeholder-${index}`}
                        >
                          <Loader2 className="h-5 w-5 animate-spin opacity-30" />
                        </div>
                      ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="surface-card rounded-3xl p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <Wand2 className="h-5 w-5 text-[var(--color-accent)]" />
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                        Resumen rápido
                      </h3>
                      <p className="text-sm text-[var(--color-text-secondary)]">
                        Auditoría y UX ya aterrizadas.
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-3 text-sm text-[var(--color-text-secondary)]">
                    <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                      Toolchain migrado a pnpm + Node.js + Vite 8 + Tailwind v4 + Vitest + OXC.
                    </li>
                    <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                      Worker dedicado para dividir imágenes sin bloquear la UI principal.
                    </li>
                    <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                      Logs automáticos por script para depurar build, lint, tests y coverage.
                    </li>
                  </ul>
                </div>

                <div className="surface-card rounded-3xl p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                    <AlertCircle className="h-4 w-4 text-[var(--color-accent)]" />
                    Consejos de uso
                  </div>
                  <ol className="space-y-3 text-sm text-[var(--color-text-secondary)]">
                    <li>1. Carga una imagen rectangular o cuadrada con la grilla visible.</li>
                    <li>
                      2. Deja que la detección automática haga su magia; si falla, ajusta filas y
                      columnas manualmente.
                    </li>
                    <li>
                      3. Activa Pixel Snapping solo si necesitas estética retro o reducción fuerte.
                    </li>
                    <li>
                      4. Usa el picker de color para limpiar fondos y exporta individualmente o por
                      lote.
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
