import type { ElementType } from "react";

interface SectionHeaderProps {
  label: string;
  icon?: ElementType;
}

export const SectionHeader = ({ label, icon: Icon }: SectionHeaderProps) => (
  <div className="mb-3 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
    {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
    <span>{label}</span>
  </div>
);
