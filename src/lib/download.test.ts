// @vitest-environment jsdom

import { describe, expect, it, vi } from "vite-plus/test";

import { createSliceFileName, downloadDataUrl } from "@/lib/download";

describe("download helpers", () => {
  it("creates stable slice file names", () => {
    expect(createSliceFileName(0)).toBe("slice_1.png");
    expect(createSliceFileName(8)).toBe("slice_9.png");
  });

  it("creates and clicks a temporary anchor for downloads", () => {
    const appendSpy = vi.spyOn(document.body, "append");
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const removeSpy = vi.spyOn(HTMLAnchorElement.prototype, "remove");

    downloadDataUrl("blob:asset", "slice_1.png");

    expect(appendSpy).toHaveBeenCalledOnce();
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(removeSpy).toHaveBeenCalledOnce();
  });
});
