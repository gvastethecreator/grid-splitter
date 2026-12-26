import type { CSSProperties } from "react";
interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
}
export function SliderControl({
  label,
  value,
  min,
  max,
  onChange,
  suffix = "",
}: SliderControlProps) {
  return (
    <label className="sl">
      <span>{label}</span>
      <span>
        {value}
        {suffix}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--f": ((value - min) / (max - min)) * 100 + "%" } as CSSProperties}
      />
    </label>
  );
}
