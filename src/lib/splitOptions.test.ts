import { describe, expect, it } from "vitest";

import {
  createDefaultSplitOptions,
  DEFAULT_BG_COLOR,
  DEFAULT_COLS,
  DEFAULT_ROWS,
  shouldSkipAutoDetectFollowUp,
} from "@/lib/splitOptions";

describe("split options", () => {
  it("builds the workbench defaults", () => {
    expect(createDefaultSplitOptions()).toMatchObject({
      autoDetect: true,
      bgRemoveColor: DEFAULT_BG_COLOR,
      cols: DEFAULT_COLS,
      rows: DEFAULT_ROWS,
    });
  });

  it("applies overrides without dropping required fields", () => {
    expect(createDefaultSplitOptions({ autoDetect: false, rows: 2 }).autoDetect).toBe(false);
    expect(createDefaultSplitOptions({ autoDetect: false, rows: 2 }).cols).toBe(DEFAULT_COLS);
  });

  it("skips the follow-up job only while auto-detect is still on", () => {
    expect(shouldSkipAutoDetectFollowUp(true)).toBe(true);
    expect(shouldSkipAutoDetectFollowUp(false)).toBe(false);
  });
});
