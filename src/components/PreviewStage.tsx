import { AlertCircle, LayoutGrid, Loader2, Maximize2, Scissors, Wand2 } from "lucide-react";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProcessingStatus, type ProcessedImage } from "@/types";

interface PreviewStageProps {
  assetCount: number;
  cols: number;
  onDownloadSlice: (dataUrl: string, id: number) => void;
  pixelSnappingEnabled: boolean;
  rows: number;
  selectedPaletteName: string;
  slices: ProcessedImage[];
  status: ProcessingStatus;
}

const previewHeading = (status: ProcessingStatus): string => {
  if (status === ProcessingStatus.PROCESSING) {
    return "Processing slices";
  }
  if (status === ProcessingStatus.ERROR) {
    return "Processing failed";
  }
  if (status === ProcessingStatus.COMPLETED) {
    return "Output ready to export";
  }
  return "Waiting for image";
};

export const PreviewStage = ({
  assetCount,
  cols,
  onDownloadSlice,
  pixelSnappingEnabled,
  rows,
  selectedPaletteName,
  slices,
  status,
}: PreviewStageProps) => (
  <section
    aria-label="Asset preview"
    className="min-h-[60vh] flex-1"
    data-animate="preview"
    id="preview-section"
  >
    <div className="surface-panel h-full rounded-[28px] p-5 md:p-6">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <SectionHeader icon={LayoutGrid} label="Preview" />
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
            {previewHeading(status)}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Download one slice from its card, or export the full batch from the controls.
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
                    aria-label={`Download slice ${slice.id + 1}`}
                    className="preview-card group relative aspect-square overflow-hidden rounded-3xl p-3 text-left transition hover:-translate-y-1"
                    data-animate="card"
                    key={slice.id}
                    onClick={() => onDownloadSlice(slice.dataUrl, slice.id)}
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
                          <Scissors className="mr-1 inline h-3 w-3" />-{slice.reductionPercentage}%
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
                  Quick read
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Local processing, visible results.
                </p>
              </div>
            </div>
            <ul className="space-y-3 text-sm text-[var(--color-text-secondary)]">
              <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                Runs entirely in your browser. Source images never leave the device.
              </li>
              <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                A dedicated worker slices images without blocking the interface.
              </li>
              <li className="rounded-2xl border border-[var(--color-border-soft)] px-3 py-3">
                Manual grid controls recover quickly when auto-detection misses.
              </li>
            </ul>
          </div>

          <div className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
              <AlertCircle className="h-4 w-4 text-[var(--color-accent)]" />
              Usage tips
            </div>
            <ol className="space-y-3 text-sm text-[var(--color-text-secondary)]">
              <li>1. Load a rectangular or square image with visible grid boundaries.</li>
              <li>
                2. Let auto-detection run first. If it misses, set rows and columns manually or
                press Detect grid.
              </li>
              <li>3. Enable Pixel Snapping only when you want deliberate retro reduction.</li>
              <li>
                4. Sample a background color, then export individual slices or the full batch.
              </li>
              <li>5. Esc closes the image. Ctrl+E or Cmd+E exports the batch.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  </section>
);
