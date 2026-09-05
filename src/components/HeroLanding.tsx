import { Eraser, Grid3X3, LayoutGrid, Monitor } from "lucide-react";

import type { RefObject } from "react";

import { ImageUploader } from "@/components/ImageUploader";

interface HeroLandingProps {
  heroRef: RefObject<HTMLDivElement | null>;
  onImageSelected: (file: File) => void;
  onInvalidFile: (reason: string) => void;
}

const FEATURES = [
  { icon: Grid3X3, label: "Auto-detection", value: "Variable grids" },
  { icon: Eraser, label: "Chroma Key", value: "Targeted cleanup" },
  { icon: Monitor, label: "Pixel Snapping", value: "Controlled retro output" },
] as const;

export const HeroLanding = ({ heroRef, onImageSelected, onInvalidFile }: HeroLandingProps) => (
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
            Turn image grids into clean, export-ready assets.
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-[var(--color-text-secondary)] md:text-base">
            Detect the grid, trim borders, remove flat backgrounds, and shape pixel-ready output
            without sending the source image anywhere.
          </p>
        </div>
      </div>

      <ImageUploader onImageSelected={onImageSelected} onInvalidFile={onInvalidFile} />

      <div className="mt-8 grid gap-3 text-left md:grid-cols-3">
        {FEATURES.map(({ icon: Icon, label, value }) => (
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
);
