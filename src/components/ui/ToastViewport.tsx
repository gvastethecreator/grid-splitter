import { message, useText } from "@/Language";
import { AlertCircle, Loader2 } from "lucide-react";
import type { ToastMessage } from "@/types";
export function ToastViewport({ toasts }: { toasts: ToastMessage[] }) {
  const text = useText();
  return (
    <div role="status" aria-live="polite" className="messages">
      {toasts.map((t) => (
        <div className="nt" key={t.id}>
          {t.type === "error" && <AlertCircle size={18} />}
          {t.type === "info" && <Loader2 className="animate-spin" size={18} />}
          {message(t.message, text)}
        </div>
      ))}
    </div>
  );
}
