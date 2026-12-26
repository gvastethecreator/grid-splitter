import { useEffect, useMemo, useRef, useState } from "react";
import { createDefaultSplitOptions } from "@/lib/splitOptions";
import { lines } from "@/lib/cuts";
import { createSliceFileName } from "@/lib/download";
import { splitImageGridInWorker } from "@/services/gridSplitterService";
import type { Alignment, CutRect, ProcessedImage, ProcessResult, SplitOptions } from "@/types";

export type Piece = ProcessedImage & {
  rect: CutRect;
  keep: boolean;
  empty: boolean;
  fileName: string;
};
type Snapshot = {
  names: Record<number, string>;
  options: SplitOptions;
  prefix: string;
  align: Alignment;
  strip: boolean;
  dismissed: boolean;
};
type History = { past: Snapshot[]; now: Snapshot; future: Snapshot[] };
const initial = (): History => ({
  past: [],
  future: [],
  now: {
    names: {},
    options: createDefaultSplitOptions({ find: "auto" }),
    prefix: "slice",
    align: "bottom",
    strip: false,
    dismissed: false,
  },
});
function release(result: ProcessResult) {
  result.images.forEach((i) => URL.revokeObjectURL(i.dataUrl));
  if (result.preview) URL.revokeObjectURL(result.preview);
}
function namePieces(result: ProcessResult, prefix: string, names: Record<number, string>) {
  let number = 0;
  const seen = new Set<string>();
  return result.images.map((image, index): Piece => {
    const rect = result.rects![index]!;
    const empty = result.empty?.includes(rect.id) ?? false;
    const keep = rect.keep ?? (!empty && !rect.speck);
    const ordinal = keep ? number++ : index;
    const base =
      names[rect.id] ||
      createSliceFileName(ordinal)
        .replace(/^slice/, () => prefix)
        .slice(0, -4);
    let fileName = base + ".png";
    if (keep) {
      let suffix = 2;
      while (seen.has(fileName.toLowerCase())) fileName = base + "-" + suffix++ + ".png";
      seen.add(fileName.toLowerCase());
    }
    return { ...image, id: rect.id, rect, empty, keep, fileName };
  });
}

export function useCutter(file: File, notify: (message: string) => void) {
  const [history, setHistory] = useState(initial);
  const { now, past, future } = history;
  const { options } = now;
  const [output, setOutput] = useState<{ options: SplitOptions; result: ProcessResult }>();
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);
  const [attempt, retry] = useState(0);
  const group = useRef({ key: "", time: 0 });
  const pending = output?.options !== options;
  const result = output?.result;
  useEffect(
    () => () => {
      if (result) release(result);
    },
    [result],
  );
  useEffect(() => {
    if (!pending) return;
    let stale = false;
    setError("");
    const loading = window.setTimeout(() => setSlow(true), 250);
    const job = window.setTimeout(
      () => {
        splitImageGridInWorker(file, options)
          .then((data) => {
            if (stale) {
              release(data);
              return;
            }
            const rects = data.rects ?? [];
            const grid = lines(rects);
            const resolved = {
              ...options,
              rects,
              find: undefined,
              autoDetect: false,
              mode: data.mode ?? options.mode,
            };
            if (data.flat && !options.bgRemoveEnabled && options.find)
              resolved.bgRemoveColor = data.flat;
            if (data.mode !== "dynamic" && grid.grid) {
              resolved.cols = grid.cols;
              resolved.rows = grid.rows;
            }
            setOutput({ options: resolved, result: data });
            setHistory((h) =>
              h.now.options === options ? { ...h, now: { ...h.now, options: resolved } } : h,
            );
            if (data.notice) notify(data.notice);
          })
          .catch((e) => {
            if (!stale) setError(e instanceof Error ? e.message : "Could not cut the picture.");
          })
          .finally(() => {
            if (!stale) {
              clearTimeout(loading);
              setSlow(false);
            }
          });
      },
      options.find ? 0 : 55,
    );
    return () => {
      stale = true;
      clearTimeout(loading);
      clearTimeout(job);
    };
  }, [file, options, attempt, pending, notify]);

  function edit(change: Partial<Snapshot>, key = "") {
    const time = performance.now(),
      merge = key && key === group.current.key && time - group.current.time < 500;
    group.current = { key, time };
    setHistory((h) => ({
      past: merge ? h.past : [...h.past.slice(-59), h.now],
      now: { ...h.now, ...change },
      future: [],
    }));
  }
  function update(change: Partial<SplitOptions>, key = "") {
    const names = change.find
      ? {}
      : change.rects
        ? Object.fromEntries(
            change.rects.filter((r) => now.names[r.id]).map((r) => [r.id, now.names[r.id]!]),
          )
        : now.names;
    edit({ options: { ...options, ...change }, names }, key);
  }
  function travel(redo = false) {
    group.current.key = "";
    setError("");
    setSlow(false);
    setHistory((h) => {
      const target = (redo ? h.future : h.past).at(-1);
      if (!target) return h;
      return redo
        ? { past: [...h.past, h.now], now: target, future: h.future.slice(0, -1) }
        : { past: h.past.slice(0, -1), now: target, future: [...h.future, h.now] };
    });
  }
  const find = (mode: SplitOptions["find"], patch: Partial<SplitOptions> = {}) =>
    update({
      find: mode,
      rects: undefined,
      spriteCount: 0,
      autoDetect: mode === "auto",
      mode: mode === "dynamic" ? "dynamic" : "grid",
      ...patch,
    });
  const pieces = useMemo(
    () => (result ? namePieces(result, now.prefix, now.names) : []),
    [result, now.prefix, now.names],
  );
  const keep = useMemo(() => pieces.filter((p) => p.keep), [pieces]);
  const setPiece = (id: number, patch: Partial<CutRect>) =>
    update({ rects: options.rects?.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const undo = () => travel();
  const redo = () => travel(true);
  return {
    now,
    options,
    edit,
    update,
    find,
    setPiece,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    result,
    pieces,
    keep,
    slow,
    error,
    pending,
    retry: () => retry((n) => n + 1),
  };
}
export type Cutter = ReturnType<typeof useCutter>;
