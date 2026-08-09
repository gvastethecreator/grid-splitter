import { describe, expect, it } from "vite-plus/test";

import { hexToRgb, normalizeHexColor, rgbToHex } from "@/lib/colors";

describe("colors helpers", () => {
  it("normalizes short hex values", () => {
    expect(normalizeHexColor("#abc")).toBe("#aabbcc");
  });

  it("returns a safe fallback for invalid values", () => {
    expect(normalizeHexColor("oops")).toBe("#000000");
  });

  it("converts rgb to hex", () => {
    expect(rgbToHex(15, 56, 15)).toBe("#0f380f");
  });

  it("converts hex to rgb", () => {
    expect(hexToRgb("#0f380f")).toEqual({ r: 15, g: 56, b: 15 });
  });
});
