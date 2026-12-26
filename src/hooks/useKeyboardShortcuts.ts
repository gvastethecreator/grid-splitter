import { useEffect } from "react";
interface KeyboardShortcutHandlers {
  onEscape: () => void;
  onExport: () => void;
  undo?: () => void;
  redo?: () => void;
  play?: () => void;
}
export function useKeyboardShortcuts({
  onEscape,
  onExport,
  undo,
  redo,
  play,
}: KeyboardShortcutHandlers) {
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const cmd = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (key === "escape") {
        onEscape();
        return;
      }
      if (cmd && key === "e") {
        e.preventDefault();
        onExport();
        return;
      }
      if (target?.matches("input:not([type=range]),select,textarea")) return;
      if (cmd && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo?.();
        else undo?.();
      }
      if (key === " " && (!target?.closest("button") || target.hasAttribute("data-p"))) {
        e.preventDefault();
        play?.();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [onEscape, onExport, undo, redo, play]);
}
