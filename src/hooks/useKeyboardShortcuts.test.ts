// @vitest-environment jsdom

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";

describe("useKeyboardShortcuts", () => {
  it("calls onEscape for Escape and onExport for Ctrl+E", () => {
    const onEscape = vi.fn();
    const onExport = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onEscape, onExport }));

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", ctrlKey: true }));

    expect(onEscape).toHaveBeenCalledOnce();
    expect(onExport).toHaveBeenCalledOnce();
  });
});
