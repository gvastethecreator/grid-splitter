import type { ReactNode } from "react";
interface ToggleProps {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
  children?: ReactNode;
}
export function Toggle({ checked, label, onChange, children }: ToggleProps) {
  return (
    <section className={checked ? "on" : ""}>
      <button
        type="button"
        className="tg"
        aria-pressed={checked}
        onClick={(event) => {
          const row = event.currentTarget.parentElement;
          onChange(!checked);
          if (!checked && row)
            requestAnimationFrame(() => {
              if (row.offsetHeight && row.classList.contains("on"))
                row.scrollIntoView({ block: "nearest" });
            });
        }}
      >
        <span>{label}</span>
        <i />
      </button>
      {checked && children && <div>{children}</div>}
    </section>
  );
}
