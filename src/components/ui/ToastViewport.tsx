import { AlertCircle, Check, Loader2, Sparkles } from "lucide-react";

import type { ToastMessage } from "@/types";

interface ToastViewportProps {
  toasts: ToastMessage[];
}

const iconByType = {
  error: AlertCircle,
  info: Loader2,
  magic: Sparkles,
  success: Check,
} satisfies Record<ToastMessage["type"], typeof Check>;

export const ToastViewport = ({ toasts }: ToastViewportProps) => (
  <div
    aria-live="polite"
    className="pointer-events-none fixed bottom-6 right-6 z-50 flex max-w-sm flex-col gap-3"
    role="status"
  >
    {toasts.map((toast) => {
      const Icon = iconByType[toast.type];
      const iconClassName = toast.type === "info" ? "animate-spin" : "";

      return (
        <div
          className="toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border border-[var(--color-border-soft)] bg-[color-mix(in_srgb,var(--color-surface-elevated)_92%,transparent)] px-4 py-3 text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-elevated)] backdrop-blur"
          key={toast.id}
        >
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)] ${iconClassName}`} />
          <span>{toast.message}</span>
        </div>
      );
    })}
  </div>
);
