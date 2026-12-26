import {
  buildDetectedCells,
  buildManualGrid,
  computeWorkSize,
  detectGridFromBuffer,
  detectSprites,
} from "sprite-detect";
import { even, fromLines, regular, scan } from "@/lib/cuts";
import { rgbToHex } from "@/lib/colors";
import type { Gaps, SplitOptions } from "@/types";

export function cornerColor({ data, width, height }: ImageData) {
  const x = Math.min(1, width - 1),
    y = Math.min(1, height - 1);
  const corners = [y, height - 1 - y].flatMap((row) =>
    [x, width - 1 - x].map((col) => (row * width + col) * 4),
  );
  const i = corners[0]!;
  if (
    corners.every(
      (j) =>
        data[j + 3]! > 250 && [0, 1, 2].every((k) => Math.abs(data[j + k]! - data[i + k]!) < 14),
    )
  ) {
    return data.slice(i, i + 3);
  }
}
function detectGrid(image: OffscreenCanvas) {
  const { workWidth: w, workHeight: h, scale } = computeWorkSize(image.width, image.height);
  const ctx = new OffscreenCanvas(w, h).getContext("2d")!;
  ctx.drawImage(image, 0, 0, w, h);
  return detectGridFromBuffer(ctx.getImageData(0, 0, w, h), scale);
}
function divisions(bands: { start: number; size: number }[], size: number, gaps: number[]) {
  return regular(
    bands.slice(1).map((b, i) => Math.round((bands[i]!.start + bands[i]!.size + b.start) / 2)),
    size,
  ).map((p, i, edges) => {
    // A missing band can put the inferred divider on the tip of a sprite.
    if (!i || i === edges.length - 1) return p;
    const tolerance = Math.min(p - edges[i - 1]!, edges[i + 1]! - p) * 0.15;
    const nearest = gaps.reduce(
      (best, mid) => (Math.abs(p - mid) < Math.abs(p - best) ? mid : best),
      Infinity,
    );
    return Math.abs(nearest - p) <= tolerance ? nearest : p;
  });
}
export function layout(
  canvas: OffscreenCanvas,
  pixels: ImageData,
  corner: Uint8ClampedArray | undefined,
  o: SplitOptions,
) {
  const { width, height, data } = pixels;
  const flat = corner ? rgbToHex(corner[0]!, corner[1]!, corner[2]!) : undefined;
  const ink = new Uint8Array(width * height);
  for (let i = 0, j = 0; i < ink.length; i++, j += 4) {
    ink[i] = Number(
      data[j + 3]! > 24 &&
        (!corner ||
          o.bgRemoveEnabled ||
          Math.abs(data[j]! - corner[0]!) +
            Math.abs(data[j + 1]! - corner[1]!) +
            Math.abs(data[j + 2]! - corner[2]!) >
            60),
    );
  }
  const legacy = !o.rects && !o.find;
  const find = o.rects
    ? undefined
    : (o.find ?? (o.mode === "dynamic" ? "dynamic" : o.autoDetect ? "grid" : undefined));
  const full = scan({ x: 0, y: 0, w: width, h: height }, width, ink).gaps;
  const grid = find === "grid" || find === "auto" ? detectGrid(canvas) : null;
  let detectedLayout, notice: string | undefined;
  let rects = o.rects;
  if (grid) {
    const xs = divisions(grid.cols, width, full.x),
      ys = divisions(grid.rows, height, full.y);
    rects = legacy ? buildDetectedCells(grid).map((r, id) => ({ ...r, id })) : fromLines(xs, ys);
    detectedLayout = legacy
      ? { cols: grid.cols.length, rows: grid.rows.length }
      : { cols: xs.length - 1, rows: ys.length - 1 };
  }
  let shapes: ReturnType<typeof detectSprites> | undefined;
  if (find === "dynamic" || find === "auto" || rects?.[0]?.shape) {
    try {
      shapes = detectSprites(pixels, o.spriteCount, o.sprites);
    } catch (error) {
      if (find !== "auto") {
        if (error instanceof Error && error.message.includes("needs transparency")) {
          throw new Error(
            flat && !o.bgRemoveEnabled
              ? "Remove the flat background first, then the shapes show"
              : "This needs a picture with a transparent background",
          );
        }
        throw error;
      }
    }
  }
  let labels: Uint32Array | undefined, excludedStrays;
  if (shapes) {
    const count = shapes.cells.length;
    const use =
      find === "dynamic" ||
      !!o.rects ||
      (count > 1 && count !== rects?.filter((r) => !scan(r, width, ink).empty).length);
    if (use) {
      labels = shapes.labels;
      detectedLayout = undefined;
      const strays = shapes.strays.map((s) => s.cell);
      excludedStrays = o.includeStrays ? [] : strays;
      if (!o.rects) {
        const cells = legacy && !o.includeStrays ? shapes.cells : [...shapes.cells, ...strays];
        rects = cells.map((r, i) => ({
          ...r,
          id: i + 1,
          shape: i + 1,
          speck: i >= count,
          keep: i >= count && o.includeStrays ? true : undefined,
        }));
        notice = `Found ${count} loose ${count === 1 ? "thing" : "things"}`;
      }
    }
  }
  if (!rects) {
    if (legacy)
      rects = buildManualGrid(width, height, o.rows, o.cols).map((r, id) => ({ ...r, id }));
    else {
      const rows = Math.min(3, height),
        cols = Math.min(3, width);
      rects = fromLines(even(cols, width), even(rows, height));
      notice = `No grid found. Starting with ${rows} by ${cols}`;
    }
  }
  const empty: number[] = [];
  const gaps: Record<number, Gaps> = {};
  if (!legacy) {
    gaps[0] = full;
    for (const r of rects) {
      const result = scan(r, width, ink, labels, r.shape);
      if (result.empty) empty.push(r.id);
      gaps[r.id] = result.gaps;
    }
  }
  if (detectedLayout)
    notice =
      `Found ${detectedLayout.rows} rows of ${detectedLayout.cols}` +
      (empty.length ? `. ${empty.length} empty, left out` : "");
  return {
    labels,
    rects,
    empty,
    gaps,
    flat,
    detectedLayout,
    notice,
    excludedStrays,
    mode: labels ? ("dynamic" as const) : ("grid" as const),
  };
}
