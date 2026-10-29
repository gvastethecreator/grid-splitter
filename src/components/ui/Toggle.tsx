interface ToggleProps {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
}

export const Toggle = ({ checked, label, onChange }: ToggleProps) => (
  <button
    aria-label={label}
    aria-pressed={checked}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
      checked ? "bg-[var(--color-accent)]" : "bg-[var(--color-surface-strong)]"
    }`}
    onClick={() => onChange(!checked)}
    type="button"
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-[var(--color-surface-base)] transition ${
        checked ? "translate-x-6" : "translate-x-1"
      }`}
    />
  </button>
);
