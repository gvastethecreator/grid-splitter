import { useText, Language } from "@/Language";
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
      <Language />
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
  const t = useText();
  return (
    <span className="num">
      <button
        aria-label={t("Fewer ", "Menos ") + label}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <NumberControl label={label} min={1} max={max} value={value} onChange={onChange} />
      <button
        aria-label={t("More ", "Más ") + label}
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
  const t = useText();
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
        <div className="seg" role="group" aria-label={t("How to cut", "Cómo cortar")}>
          <button aria-pressed={!shapes} onClick={() => shapes && find("grid")}>
            {t("In a grid", "En grilla")}
          </button>
          <button aria-pressed={shapes} onClick={() => !shapes && find("dynamic")}>
            {t("Around each thing", "Por objeto")}
          </button>
        </div>
        {shapes ? (
          <span className="mk">
            <Step
              label={t("Things", "Objetos")}
              value={
                o.spriteCount ||
                new Set(rects.filter((r) => !r.speck).map((r) => r.shape)).size ||
                1
              }
              max={256}
              onChange={(spriteCount) => find("dynamic", { spriteCount })}
            />{" "}
            {t("things", "objetos")}
          </span>
        ) : (
          <span className="mk">
            <Step
              label={t("Rows", "Filas")}
              value={grid.grid ? grid.rows : o.rows}
              max={Math.min(h, 32)}
              onChange={(n) => change("rows", n)}
            />{" "}
            {t("by", "por")}
            <Step
              label={t("Columns", "Columnas")}
              value={grid.grid ? grid.cols : o.cols}
              max={Math.min(w, 32)}
              onChange={(n) => change("cols", n)}
            />
            {!!rects.length && !grid.grid && (
              <em>
                {rects.length} {t("pieces, by hand", "piezas a mano")}
              </em>
            )}
          </span>
        )}
        <button className="ln" onClick={() => find("auto")}>
          {t("Find the cuts", "Detectar cortes")}
        </button>
        {!shapes && (
          <div className="seg" role="group" aria-label={t("Knife cuts", "Cuchilla")}>
            <span className="dim">{t("Knife cuts", "Cuchilla")}</span>
            <button aria-pressed={!one} onClick={() => scope(false)}>
              {t("all the way", "de lado a lado")}
            </button>
            <button aria-pressed={one} onClick={() => scope(true)}>
              {t("one piece", "una pieza")}
            </button>
          </div>
        )}
      </div>
      <div className="fi">
        <button className="ln" disabled={!c.canUndo} title="Ctrl Z" onClick={c.undo}>
          {t("Undo", "Deshacer")}
        </button>
        <button className="ln" disabled={!c.canRedo} title="Ctrl Shift Z" onClick={c.redo}>
          {t("Redo", "Rehacer")}
        </button>
        <button className="ln" onClick={close}>
          {t("Another picture", "Otra imagen")}
        </button>
      </div>
    </header>
  );
}
