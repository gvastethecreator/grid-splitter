import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { EmptyState } from "@/components/EmptyState";
import { PreviewStage } from "@/components/PreviewStage";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SourcePreview } from "@/components/SourcePreview";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { WorkbenchHeader } from "@/components/WorkbenchHeader";
import { useImageIntake } from "@/hooks/useImageIntake";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useToasts } from "@/hooks/useToasts";
import {
  createSliceFileName,
  createZipFileName,
  downloadDataUrl,
  downloadZip,
  zipSlices,
} from "@/lib/download";
import { validateImageBudget } from "@/lib/files";
import { getAssetCount } from "@/lib/grid";
import { extractDominantColors } from "@/lib/palette";
import {
  PROCESS_DEBOUNCE_MS,
  createDefaultSplitOptions,
  shouldSkipAutoDetectFollowUp,
} from "@/lib/splitOptions";
import { splitImageGridInWorker } from "@/services/gridSplitterService";
import { ProcessingStatus, type GridCell, type ProcessedImage, type SplitOptions } from "@/types";

const revokeSliceUrls = (images: ProcessedImage[]) => {
  for (const image of images) {
    if (image.dataUrl.startsWith("blob:")) {
      URL.revokeObjectURL(image.dataUrl);
    }
  }
};

const App = () => {
  const processingRevisionRef = useRef(0);
  const skipNextProcessRef = useRef(false);

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [slices, setSlices] = useState<ProcessedImage[]>([]);
  const [strays, setStrays] = useState<GridCell[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [processingError, setProcessingError] = useState("");
  const [options, setOptions] = useState<SplitOptions>(() => createDefaultSplitOptions());
  const [shouldAutoDetect, setShouldAutoDetect] = useState(true);
  const [imagePalette, setImagePalette] = useState<string[]>([]);
  const [isPickingColor, setIsPickingColor] = useState(false);
  const [activeSliceId, setActiveSliceId] = useState<number | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const { addToast, toasts } = useToasts();

  const processingOptions = useMemo<SplitOptions>(
    () => ({ ...options, autoDetect: options.mode === "grid" && shouldAutoDetect }),
    [options, shouldAutoDetect],
  );

  const patchOptions = useCallback((changes: Partial<SplitOptions>) => {
    setOptions((current) => ({ ...current, ...changes }));
  }, []);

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
      if (!active) return;
      setSourceImage(image);
      setImagePalette(extractDominantColors(image));
    };
    image.onerror = () => {
      if (!active) return;
      setStatus(ProcessingStatus.ERROR);
      addToast("error", "The selected image could not be loaded.");
    };
    image.src = objectUrl;

    return () => {
      active = false;
      URL.revokeObjectURL(objectUrl);
    };
  }, [addToast, originalFile]);

  useEffect(
    () => () => {
      revokeSliceUrls(slices);
    },
    [slices],
  );

  const processImage = useCallback(async () => {
    if (!originalFile) return;

    const revision = ++processingRevisionRef.current;
    setStatus(ProcessingStatus.PROCESSING);
    setProcessingError("");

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
      setStrays(result.excludedStrays ?? []);

      if (shouldSkipAutoDetectFollowUp(processingOptions.autoDetect ?? false)) {
        skipNextProcessRef.current = true;
        const layout = result.detectedLayout;
        if (layout && (layout.rows !== options.rows || layout.cols !== options.cols)) {
          patchOptions({ cols: layout.cols, rows: layout.rows });
          addToast("magic", `Grid detected automatically: ${layout.rows}×${layout.cols}.`);
        }
        setShouldAutoDetect(false);
      }

      setStatus(ProcessingStatus.COMPLETED);
    } catch (error) {
      if (revision !== processingRevisionRef.current) return;
      console.error(error);
      setStatus(ProcessingStatus.ERROR);
      const message = error instanceof Error ? error.message : "The image could not be processed.";
      setProcessingError(message);
      addToast("error", message);
    }
  }, [addToast, options.cols, options.rows, originalFile, patchOptions, processingOptions]);

  useEffect(() => {
    if (!originalFile) return;

    if (skipNextProcessRef.current) {
      skipNextProcessRef.current = false;
      return;
    }

    setStatus(ProcessingStatus.PROCESSING);
    const timeoutId = window.setTimeout(() => {
      void processImage();
    }, PROCESS_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
      processingRevisionRef.current += 1;
    };
  }, [originalFile, processImage]);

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
    setStrays([]);
    setProcessingError("");
    setOptions(createDefaultSplitOptions());
    setShouldAutoDetect(true);
    setIsPickingColor(false);
    setActiveSliceId(null);
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      const validation = await validateImageBudget(file);
      if (!validation.valid) {
        addToast("error", validation.reason ?? "Invalid file.");
        return;
      }
      resetState();
      setOriginalFile(file);
    },
    [addToast, resetState],
  );

  const openFile = useCallback(
    (file: File) => {
      void handleFile(file);
    },
    [handleFile],
  );
  const { isDragging } = useImageIntake(openFile);

  const handleModeChange = (mode: "grid" | "dynamic") => {
    patchOptions({ mode });
    setShouldAutoDetect(false);
  };

  const handleGridChange = (changes: Pick<SplitOptions, "cols" | "rows">) => {
    patchOptions(changes);
    setShouldAutoDetect(false);
  };

  const handlePick = (hex: string) => {
    patchOptions({ bgRemoveColor: hex, bgRemoveEnabled: true });
    setIsPickingColor(false);
    addToast("success", `Color sampled: ${hex}.`);
  };

  const handleDownloadSlice = useCallback((dataUrl: string, id: number) => {
    downloadDataUrl(dataUrl, createSliceFileName(id));
  }, []);

  const canExport = status === ProcessingStatus.COMPLETED && slices.length > 0;

  const handleExportZip = useCallback(async () => {
    if (!canExport || isZipping || !originalFile) return;
    setIsZipping(true);
    try {
      downloadZip(await zipSlices(slices), createZipFileName(originalFile.name));
    } catch (error) {
      console.error(error);
      addToast("error", "The ZIP could not be built.");
    } finally {
      setIsZipping(false);
    }
  }, [addToast, canExport, isZipping, originalFile, slices]);

  const exportZip = useCallback(() => {
    void handleExportZip();
  }, [handleExportZip]);

  const handleEscape = useCallback(() => {
    if (isPickingColor) {
      setIsPickingColor(false);
    } else if (originalFile) {
      resetState();
    }
  }, [isPickingColor, originalFile, resetState]);

  useKeyboardShortcuts({ onEscape: handleEscape, onExport: exportZip });

  const handleRetry = () => {
    skipNextProcessRef.current = false;
    void processImage();
  };

  const handleRedetect = () => {
    skipNextProcessRef.current = false;
    setShouldAutoDetect(true);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href={originalFile ? "#preview-section" : "#main-content"}>
        {originalFile ? "Skip to preview" : "Skip to content"}
      </a>
      <ToastViewport toasts={toasts} />
      {isDragging && originalFile ? (
        <div aria-hidden="true" className="drop-veil">
          Drop to open this image instead
        </div>
      ) : null}
      {originalFile ? (
        <>
          <WorkbenchHeader
            canExport={canExport}
            count={slices.length}
            fileName={originalFile.name}
            isZipping={isZipping}
            mode={options.mode ?? "grid"}
            onClose={resetState}
            onExport={exportZip}
            onModeChange={handleModeChange}
            status={status}
          />
          <main className="workbench">
            {sourceImage ? (
              <SourcePreview
                activeId={activeSliceId}
                image={sourceImage}
                onPick={handlePick}
                picking={isPickingColor}
                slices={status === ProcessingStatus.COMPLETED ? slices : []}
                strays={status === ProcessingStatus.COMPLETED ? strays : []}
              />
            ) : (
              <section
                aria-label="Source image with cuts"
                className="preview"
                id="preview-section"
              />
            )}
            <SettingsPanel
              cutCount={slices.length}
              error={processingError}
              imagePalette={imagePalette}
              isPicking={isPickingColor}
              onChange={patchOptions}
              onGridChange={handleGridChange}
              onPickToggle={() => setIsPickingColor((current) => !current)}
              onRedetect={handleRedetect}
              onRetry={handleRetry}
              options={options}
              status={status}
            />
            <PreviewStage
              expectedCount={
                options.mode === "dynamic"
                  ? options.spriteCount || 4
                  : getAssetCount(options.rows, options.cols)
              }
              onActive={setActiveSliceId}
              onDownloadSlice={handleDownloadSlice}
              slices={slices}
              status={status}
            />
          </main>
        </>
      ) : (
        <EmptyState isDragging={isDragging} onFile={openFile} />
      )}
    </div>
  );
};

export default App;
