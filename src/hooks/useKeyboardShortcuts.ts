import { useEffect } from "react";

interface KeyboardShortcutHandlers {
  onEscape: () => void;
  onExport: () => void;
}

export const useKeyboardShortcuts = ({ onEscape, onExport }: KeyboardShortcutHandlers): void => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "e") {
        event.preventDefault();
        onExport();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onEscape, onExport]);
};
