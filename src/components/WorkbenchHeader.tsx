import { LayoutGrid, X } from "lucide-react";

import { ProcessingStatus } from "@/types";

interface WorkbenchHeaderProps {
  fileName: string;
  onClose: () => void;
  status: ProcessingStatus;
  statusLabel: string;
}

export const WorkbenchHeader = ({
  fileName,
  onClose,
  status,
  statusLabel,
}: WorkbenchHeaderProps) => (
  <header
    aria-label="Main toolbar"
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
          <p className="truncate text-sm text-[var(--color-text-secondary)]">{fileName}</p>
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
          aria-label="Close image"
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] transition hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
          onClick={onClose}
          title="Close image"
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  </header>
);
