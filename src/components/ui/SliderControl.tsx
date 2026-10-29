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
    <div className="slider-control">
      <div className="slider-heading">
        <label>{label}</label>
        <span className="slider-value">
          {value}
          {suffix}
        </span>
      </div>

      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--color-surface-strong)]">
          <div
            className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <input
          aria-label={label}
          className="range-slider relative z-10 block h-5 w-full appearance-none bg-transparent"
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
