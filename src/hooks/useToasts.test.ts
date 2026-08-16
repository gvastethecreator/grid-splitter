// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { useToasts } from "@/hooks/useToasts";

describe("useToasts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with an empty toast list", () => {
    const { result } = renderHook(() => useToasts());
    expect(result.current.toasts).toEqual([]);
  });

  it("adds a toast via addToast", () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.addToast("success", "¡Guardado!");
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]).toMatchObject({
      type: "success",
      message: "¡Guardado!",
    });
  });

  it("removes a toast after the auto-dismiss timeout", () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.addToast("info", "Processing…");
    });

    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(result.current.toasts).toHaveLength(0);
  });

  it("removes a specific toast via removeToast", () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.addToast("error", "Error A");
      result.current.addToast("success", "Success B");
    });

    expect(result.current.toasts).toHaveLength(2);

    const firstId = result.current.toasts[0]!.id;

    act(() => {
      result.current.removeToast(firstId);
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]!.message).toBe("Success B");
  });

  it("supports multiple toast types", () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.addToast("error", "Fallo");
      result.current.addToast("magic", "Magia");
    });

    expect(result.current.toasts).toHaveLength(2);
    expect(result.current.toasts[0]!.type).toBe("error");
    expect(result.current.toasts[1]!.type).toBe("magic");
  });
});
