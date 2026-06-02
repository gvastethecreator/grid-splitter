import type { ChangeEvent } from "react";

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
}

export const SliderControl = ({
  label,
  value,
  min,
  max,
  onChange,
  suffix = "",
}: SliderControlProps) => {
  const progress = ((value - min) / (max - min)) * 100;

  return (
    <div className="group mb-5">
      <div className="mb-2 flex items-center justify-between gap-4">
        <label className="text-xs font-medium text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-text-primary)]">
          {label}
        </label>
        <span className="rounded-full border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-2 py-1 font-mono text-[11px] text-[var(--color-text-secondary)]">
          {value}
          {suffix}
        </span>
      </div>

      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--color-surface-strong)]">
          <div
            className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <input
          aria-label={label}
          className="range-slider relative z-10 h-6 w-full appearance-none bg-transparent"
          max={max}
          min={min}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(Number(event.target.value))}
          type="range"
          value={value}
        />
      </div>
    </div>
  );
};
