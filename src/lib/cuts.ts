import type { CutRect, GridCell, Gaps } from "@/types";
import { clamp } from "./grid";

export type Axis = "x" | "y";
export type Point = { x: number; y: number };
export type Knife = { ax: Axis; p: number; rect: GridCell; only?: number; snapped?: boolean };
export interface Seam {
  ax: Axis;
  p: number;
  a: number;
  b: number;
  left: Set<number>;
  right: Set<number>;
}
export const cross = (ax: Axis) => (ax === "x" ? "y" : "x");
export const lengthKey = (ax: Axis) => (ax === "x" ? "w" : "h");
const end = (r: GridCell, ax: Axis) => r[ax] + r[lengthKey(ax)];
export const even = (count: number, size: number) => {
  const n = Math.min(size, count);
  return Array.from({ length: n + 1 }, (_, i) => Math.round((i * size) / n));
};
export const fromLines = (xs: number[], ys: number[]): CutRect[] =>
  ys.slice(1).flatMap((bottom, row) =>
    xs.slice(1).map((right, col) => {
      const x = xs[col]!,
        y = ys[row]!;
      return { x, y, w: right - x, h: bottom - y, id: row * (xs.length - 1) + col + 1 };
    }),
  );
export function lines(rects: CutRect[]) {
  const edges = (ax: Axis) =>
    [...new Set(rects.flatMap((r) => [r[ax], end(r, ax)]))].sort((a, b) => a - b);
  const xs = edges("x"),
    ys = edges("y");
  return {
    xs,
    ys,
    rows: ys.length - 1,
    cols: xs.length - 1,
    grid: rects.length > 0 && rects.length === (xs.length - 1) * (ys.length - 1),
  };
}

// Recover missing divisions when a band spans several typical cells.
export function regular(cuts: number[], size: number) {
  const edges = [0, ...cuts, size];
  const widths = edges.slice(1).map((v, i) => v - edges[i]!);
  const median = [...widths].sort((a, b) => a - b)[Math.floor((widths.length - 1) / 2)]!;
  const out = [0];
  widths.forEach((w, i) => {
    const ratio = w / median,
      n = Math.round(ratio);
    if (n > 1 && n <= 4 && Math.abs(ratio - n) < 0.38) {
      for (let j = 1; j < n; j++) out.push(Math.round(edges[i]! + (w * j) / n));
    }
    out.push(edges[i + 1]!);
  });
  return out;
}

export function slice(rects: CutRect[], { ax, p, only }: Knife) {
  let next = rects.reduce((m, r) => Math.max(m, r.id), 0);
  const len = lengthKey(ax);
  const result = rects.flatMap((r) => {
    if ((only !== undefined && r.id !== only) || p <= r[ax] || p >= end(r, ax)) return [r];
    return [
      { ...r, [len]: p - r[ax] },
      { ...r, id: ++next, [ax]: p, [len]: end(r, ax) - p },
    ];
  });
  // The detector already put shapes in reading order. Keep fragments together.
  return rects[0]?.shape ? result : result.sort((a, b) => a.y - b.y || a.x - b.x);
}

// Only contiguous boundaries of the same source shape travel together.
export function seams(rects: CutRect[]) {
  const result: Seam[] = [];
  for (const ax of ["x", "y"] as const) {
    const by = cross(ax);
    const starts = new Map<number, CutRect[]>();
    for (const r of rects) {
      const list = starts.get(r[ax]) ?? [];
      list.push(r);
      starts.set(r[ax], list);
    }
    const segments = [];
    for (const l of rects) {
      for (const r of starts.get(end(l, ax)) ?? []) {
        if (l.shape !== r.shape) continue;
        const a = Math.max(l[by], r[by]),
          b = Math.min(end(l, by), end(r, by));
        if (b > a) segments.push({ p: r[ax], a, b, l, r });
      }
    }
    let current: Seam | undefined, shape: number | undefined;
    for (const { p, a, b, l, r } of segments.sort(
      (u, v) => u.p - v.p || (u.l.shape ?? 0) - (v.l.shape ?? 0) || u.a - v.a,
    )) {
      if (!current || current.p !== p || shape !== l.shape || a > current.b) {
        current = { ax, p, a, b, left: new Set(), right: new Set() };
        result.push(current);
        shape = l.shape;
      }
      current.b = Math.max(current.b, b);
      current.left.add(l.id);
      current.right.add(r.id);
    }
  }
  return result;
}
function pairs(rects: CutRect[], q: Seam) {
  const by = cross(q.ax),
    right = new Map(rects.filter((r) => q.right.has(r.id)).map((r) => [r[by], r]));
  const matches = new Map<number, CutRect>();
  for (const l of rects) {
    if (!q.left.has(l.id)) continue;
    const r = right.get(l[by]);
    if (r && end(l, by) === end(r, by)) matches.set(l.id, r);
  }
  return matches;
}
export function canJoin(rects: CutRect[], q: Seam) {
  return q.left.size === q.right.size && pairs(rects, q).size === q.left.size;
}
export function join(rects: CutRect[], q: Seam) {
  if (!canJoin(rects, q)) return rects;
  const matches = pairs(rects, q),
    len = lengthKey(q.ax);
  return rects
    .filter((r) => !q.right.has(r.id))
    .map((l) => {
      const r = matches.get(l.id);
      if (!r) return l;
      const combined = { ...l, [len]: l[len] + r[len] };
      if (l.keep !== r.keep) combined.keep = l.keep || r.keep || undefined;
      return combined;
    });
}
export const limits = (rects: CutRect[], q: Seam) =>
  [
    Math.max(...rects.filter((r) => q.left.has(r.id)).map((r) => r[q.ax] + 1)),
    Math.min(...rects.filter((r) => q.right.has(r.id)).map((r) => end(r, q.ax) - 1)),
  ] as const;
export function moveSeam(rects: CutRect[], q: Seam, value: number) {
  const { ax } = q,
    len = lengthKey(ax),
    p = clamp(value, ...limits(rects, q));
  return rects.map((r) =>
    q.left.has(r.id)
      ? { ...r, [len]: p - r[ax] }
      : q.right.has(r.id)
        ? { ...r, [ax]: p, [len]: end(r, ax) - p }
        : r,
  );
}

export function gaps(projection: Uint8Array, origin: number) {
  const centers: number[] = [];
  let last = -1;
  for (let i = 0; i < projection.length; i++) {
    if (!projection[i]) continue;
    if (last >= 0 && i - last > 2) centers.push(origin + Math.round((last + 1 + i) / 2));
    last = i;
  }
  return centers;
}
export function scan(
  rect: GridCell,
  width: number,
  ink: Uint8Array,
  labels?: Uint32Array,
  shape?: number,
) {
  const xs = new Uint8Array(rect.w),
    ys = new Uint8Array(rect.h);
  for (let y = 0; y < rect.h; y++) {
    let i = (rect.y + y) * width + rect.x;
    for (let x = 0; x < rect.w; x++, i++) {
      if (ink[i] && (!labels || labels[i] === shape)) xs[x] = ys[y] = 1;
    }
  }
  return { empty: !xs.includes(1), gaps: { x: gaps(xs, rect.x), y: gaps(ys, rect.y) } };
}
export const inside = (r: GridCell, p: Point) =>
  p.x >= r.x && p.x < end(r, "x") && p.y >= r.y && p.y < end(r, "y");
export function aim(
  point: Point,
  rect: GridCell,
  scale: number,
  empty?: Gaps,
  forced?: Axis,
  only?: number,
): Knife | null {
  const dist = (a: Axis) => Math.min(point[a] - rect[a], end(rect, a) - point[a]);
  const ax = forced ?? (dist("x") < dist("y") ? "x" : "y");
  if (rect[lengthKey(ax)] < 2) return null;
  let p = clamp(Math.round(point[ax]), rect[ax] + 1, end(rect, ax) - 1);
  let closest = 26,
    snapped = false;
  for (const mid of empty?.[ax] ?? []) {
    const distance = Math.abs(mid - point[ax]) * scale;
    if (distance < closest && mid > rect[ax] && mid < end(rect, ax)) {
      p = mid;
      snapped = true;
      closest = distance;
    }
  }
  return { ax, p, rect, only, snapped };
}
export function nearby(list: Seam[], point: Point, scale: number) {
  let best: Seam | undefined,
    distance = 8;
  for (const s of list) {
    const pos = point[cross(s.ax)],
      d = Math.abs(point[s.ax] - s.p) * scale;
    if (pos >= s.a && pos <= s.b && d <= distance) {
      best = s;
      distance = d;
    }
  }
  return best;
}
