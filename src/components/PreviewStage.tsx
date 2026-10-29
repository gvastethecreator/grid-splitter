import { Download, Loader2 } from "lucide-react";

import { createSliceFileName } from "@/lib/download";
import { ProcessingStatus, type ProcessedImage } from "@/types";

interface PreviewStageProps {
  expectedCount: number;
  onActive: (id: number | null) => void;
  onDownloadSlice: (dataUrl: string, id: number) => void;
  slices: ProcessedImage[];
  status: ProcessingStatus;
}

/** Strip of finished cuts. Clicking one downloads that PNG. */
export const PreviewStage = ({
  expectedCount,
  onActive,
  onDownloadSlice,
  slices,
  status,
}: PreviewStageProps) => (
  <section aria-busy={status === ProcessingStatus.PROCESSING} aria-label="Cuts" className="strip">
    <h2>
      Cuts <span>{slices.length}</span>
      <small>Click one to download its PNG</small>
    </h2>
    <ul>
      {slices.map((slice) => (
        <li key={slice.id}>
          <button
            aria-label={`Download ${createSliceFileName(slice.id)}`}
            disabled={status !== ProcessingStatus.COMPLETED}
            onBlur={() => onActive(null)}
            onClick={() => onDownloadSlice(slice.dataUrl, slice.id)}
            onFocus={() => onActive(slice.id)}
            onMouseEnter={() => onActive(slice.id)}
            onMouseLeave={() => onActive(null)}
            type="button"
          >
            <span className="thumb checkerboard">
              <img alt="" src={slice.dataUrl} />
              <Download aria-hidden="true" size={14} />
            </span>
            <span className="thumb-label">
              <b>{String(slice.id + 1).padStart(2, "0")}</b> {slice.width}×{slice.height}
            </span>
          </button>
        </li>
      ))}
      {!slices.length && status === ProcessingStatus.PROCESSING
        ? Array.from({ length: Math.min(expectedCount, 8) }, (_, index) => (
            <li className="thumb-skeleton" key={index}>
              <Loader2 className="animate-spin" size={16} />
            </li>
          ))
        : null}
    </ul>
  </section>
);
