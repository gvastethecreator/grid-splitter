import { Download, Grid3X3, Loader2, Scan, X } from "lucide-react";

import { ProcessingStatus } from "@/types";

type Mode = "grid" | "dynamic";

interface WorkbenchHeaderProps {
  canExport: boolean;
  count: number;
  fileName: string;
  isZipping: boolean;
  mode: Mode;
  onClose: () => void;
  onExport: () => void;
  onModeChange: (mode: Mode) => void;
  status: ProcessingStatus;
}

export const WorkbenchHeader = ({
  canExport,
  count,
  fileName,
  isZipping,
  mode,
  onClose,
  onExport,
  onModeChange,
  status,
}: WorkbenchHeaderProps) => (
  <header aria-label="Main toolbar" className="topbar">
    <span className="brand">
      <Grid3X3 aria-hidden="true" size={18} />
      grid<span>splitter</span>
    </span>
    <span className="file-name" title={fileName}>
      {fileName}
    </span>
    <div aria-label="Split mode" className="segmented" role="group">
      <button aria-pressed={mode === "grid"} onClick={() => onModeChange("grid")} type="button">
        <Grid3X3 aria-hidden="true" size={15} />
        Grid
      </button>
      <button
        aria-pressed={mode === "dynamic"}
        onClick={() => onModeChange("dynamic")}
        type="button"
      >
        <Scan aria-hidden="true" size={15} />
        Dynamic
      </button>
    </div>
    <span aria-live="polite" className={`status status-${status.toLowerCase()}`} role="status">
      {status === ProcessingStatus.PROCESSING ? "Processing" : null}
      {status === ProcessingStatus.ERROR ? "Needs attention" : null}
    </span>
    <button className="primary" disabled={!canExport || isZipping} onClick={onExport} type="button">
      {status === ProcessingStatus.PROCESSING || isZipping ? (
        <Loader2 aria-hidden="true" className="animate-spin" size={16} />
      ) : (
        <Download aria-hidden="true" size={16} />
      )}
      Download ZIP
      <span className="count">{count}</span>
    </button>
    <button aria-label="Close image" className="icon-button" onClick={onClose} type="button">
      <X aria-hidden="true" size={17} />
    </button>
  </header>
);
