// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { unzipSync } from "fflate";

import {
  createSliceFileName,
  createStripFileName,
  createZipFileName,
  downloadDataUrl,
  zipSlices,
} from "@/lib/download";

describe("download helpers", () => {
  it("creates stable slice and archive file names", () => {
    expect(createSliceFileName(0)).toBe("slice_01.png");
    expect(createSliceFileName(11)).toBe("slice_12.png");
    expect(createStripFileName("hero.sheet.png")).toBe("hero.sheet-strip.png");
    expect(createZipFileName("hero.sheet.png")).toBe("hero.sheet-slices.zip");
  });

  it("packs every slice into a ZIP that unpacks to the same bytes", async () => {
    const png = (value: number) => new Uint8Array([0x89, 0x50, value]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => ({ arrayBuffer: async () => png(Number(url.slice(5))).buffer })),
    );
    const files = unzipSync(
      await zipSlices([
        { id: 0, dataUrl: "blob:1" },
        { id: 1, dataUrl: "blob:2" },
      ]),
    );
    vi.unstubAllGlobals();
    expect(Object.keys(files)).toEqual(["slice_01.png", "slice_02.png"]);
    expect([...files["slice_02.png"]!]).toEqual([0x89, 0x50, 2]);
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
