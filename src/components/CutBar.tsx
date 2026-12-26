import { even, fromLines, lines } from "@/lib/cuts";
import type { Cutter } from "@/hooks/useCutter";
import { NumberControl } from "./ui/NumberControl";

export function Brand() {
  return (
    <div className="brand">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <path fill="#eee" d="M2 2h11v26H2z" />
        <path fill="#eee" d="M17 6h11v26H17z" opacity=".55" />
        <path fill="#f5d000" d="M14 0h2v30h-2z" />
      </svg>
      <b>grid-splitter</b>
    </div>
  );
}
function Step({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <span className="num">
      <button
        aria-label={"Fewer " + label}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <NumberControl label={label} min={1} max={max} value={value} onChange={onChange} />
      <button
        aria-label={"More " + label}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </span>
  );
}
export function CutBar({
  cutter: c,
  image,
  one,
  scope,
  close,
}: {
  cutter: Cutter;
  image: HTMLImageElement;
  one: boolean;
  scope: (v: boolean) => void;
  close: () => void;
}) {
  const { options: o, update, find } = c;
  const shapes = o.mode === "dynamic";
  const rects = o.rects ?? c.result?.rects ?? [];
  const grid = lines(rects);
  const { naturalWidth: w, naturalHeight: h } = image;
  function change(key: "rows" | "cols", n: number) {
    const xs = key === "cols" ? even(n, w) : grid.grid ? grid.xs : even(o.cols, w);
    const ys = key === "rows" ? even(n, h) : grid.grid ? grid.ys : even(o.rows, h);
    update({ rects: fromLines(xs, ys), rows: ys.length - 1, cols: xs.length - 1, find: undefined });
  }
  return (
    <header>
      <Brand />
      <div className="how">
        <div className="seg" role="group" aria-label="How to cut">
          <button aria-pressed={!shapes} onClick={() => shapes && find("grid")}>
            In a grid
          </button>
          <button aria-pressed={shapes} onClick={() => !shapes && find("dynamic")}>
            Around each thing
          </button>
        </div>
        {shapes ? (
          <span className="mk">
            <Step
              label="Things"
              value={
                o.spriteCount ||
                new Set(rects.filter((r) => !r.speck).map((r) => r.shape)).size ||
                1
              }
              max={256}
              onChange={(spriteCount) => find("dynamic", { spriteCount })}
            />{" "}
            things
          </span>
        ) : (
          <span className="mk">
            <Step
              label="Rows"
              value={grid.grid ? grid.rows : o.rows}
              max={Math.min(h, 32)}
              onChange={(n) => change("rows", n)}
            />{" "}
            by
            <Step
              label="Columns"
              value={grid.grid ? grid.cols : o.cols}
              max={Math.min(w, 32)}
              onChange={(n) => change("cols", n)}
            />
            {!!rects.length && !grid.grid && <em>{rects.length} pieces, by hand</em>}
          </span>
        )}
        <button className="ln" onClick={() => find("auto")}>
          Find the cuts
        </button>
        {!shapes && (
          <div className="seg" role="group" aria-label="Knife cuts">
            <span className="dim">Knife cuts</span>
            <button aria-pressed={!one} onClick={() => scope(false)}>
              all the way
            </button>
            <button aria-pressed={one} onClick={() => scope(true)}>
              one piece
            </button>
          </div>
        )}
      </div>
      <div className="fi">
        <button className="ln" disabled={!c.canUndo} title="Ctrl Z" onClick={c.undo}>
          Undo
        </button>
        <button className="ln" disabled={!c.canRedo} title="Ctrl Shift Z" onClick={c.redo}>
          Redo
        </button>
        <button className="ln" onClick={close}>
          Another picture
        </button>
      </div>
    </header>
  );
}
