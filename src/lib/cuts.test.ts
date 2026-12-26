import { expect, it } from "vitest";
import { aim, canJoin, fromLines, join, moveSeam, regular, scan, seams, slice } from "./cuts";
const grid = fromLines([0, 30, 60], [0, 20, 40]);
it("cuts, moves both sides and rejoins a complete column", () => {
  const cut = slice(grid, { ax: "x", p: 10, rect: { x: 0, y: 0, w: 60, h: 40 } });
  const moved = moveSeam(cut, seams(cut)[0]!, 13);
  expect(moved.map((r) => r.w)).toEqual([13, 17, 30, 13, 17, 30]);
  expect(join(moved, seams(moved)[0]!)).toEqual(grid);
});
it("keeps a local cut and rejects a misaligned join", () => {
  const parts = slice(grid, { ax: "x", p: 15, rect: grid[0]!, only: 1 });
  const [local, , across] = seams(parts);
  expect(parts).toHaveLength(5);
  expect(canJoin(parts, across!)).toBe(false);
  expect(join(parts, local!)).toEqual(grid);
});
it("excludes empty cells and snaps to internal gaps only within screen reach", () => {
  const rect = { x: 0, y: 0, w: 100, h: 1 };
  const ink = new Uint8Array(100);
  expect(scan(rect, 100, ink).empty).toBe(true);
  ink[15] = ink[84] = 1;
  const result = scan(rect, 100, ink);
  expect(result.empty).toBe(false);
  expect(aim({ x: 30, y: 0 }, rect, 1, result.gaps, "x")).toMatchObject({ p: 50, snapped: true });
  expect(aim({ x: 30, y: 0 }, rect, 2, result.gaps, "x")?.p).toBe(30);
  expect(regular([202, 405, 590, 1021], 1200)).toEqual([0, 202, 405, 590, 806, 1021, 1200]);
});
