import { useText } from "@/Language";
import { useEffect, useRef } from "react";
import type { Piece } from "@/hooks/useCutter";
import { cleanName } from "@/lib/download";

type Props = {
  pieces: Piece[];
  selected?: number;
  select: (id: number) => void;
  toggle: (piece: Piece) => void;
  rename: (id: number, name: string) => void;
  bring: () => void;
};
export function Tray({ pieces, selected, select, toggle, rename, bring }: Props) {
  const t = useText();
  const tray = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = tray.current;
    const piece = row?.querySelector<HTMLButtonElement>("[data-sel] [data-p]");
    if (!row || !piece) return;
    const bounds = piece.getBoundingClientRect(),
      box = row.getBoundingClientRect();
    if (bounds.left < box.left || bounds.right > box.right)
      row.scrollLeft += bounds.left - box.left - (box.width - bounds.width) / 2;
  }, [selected]);
  const hidden = pieces.filter((p) => p.rect.speck && !p.keep);
  const visible = pieces.filter((p) => !p.rect.speck || p.keep);
  const maxH = Math.max(1, ...visible.map((p) => p.height)),
    maxW = Math.max(1, ...visible.map((p) => p.width));
  return (
    <section className="tray" ref={tray} aria-label={t("Pieces", "Piezas")}>
      {visible.map((p, index) => {
        const { id, keep, fileName, width, height } = p;
        return (
          <div
            key={id}
            className="pc"
            data-out={!keep || undefined}
            data-sel={selected === id || undefined}
          >
            <button
              data-p={id}
              aria-pressed={selected === id}
              aria-label={`${keep ? fileName : p.empty ? t("Empty", "Vacía") : t("Left out", "Excluida")}, ${width} ${t("by", "por")} ${height} ${t("pixels", "píxeles")}`}
              onClick={() => select(id)}
              onKeyDown={(event) => {
                const key = event.key;
                if (key === "ArrowRight" || key === "ArrowLeft") {
                  event.preventDefault();
                  const next = visible[index + (key === "ArrowRight" ? 1 : -1)];
                  if (next) {
                    select(next.id);
                    const target = tray.current?.querySelector<HTMLButtonElement>(
                      `[data-p="${next.id}"]`,
                    );
                    target?.focus({ preventScroll: true });
                    target?.scrollIntoView({ block: "nearest", inline: "nearest" });
                  }
                }
                if (key === "Delete" || key.toLowerCase() === "x") {
                  event.preventDefault();
                  toggle(p);
                }
              }}
            >
              <img
                src={p.dataUrl}
                alt=""
                draggable={false}
                style={{
                  maxHeight: "var(--height)",
                  width: `min(${(width * 170) / maxW}px, calc(var(--height) * ${width / maxH}))`,
                }}
              />
            </button>
            <button
              className="kp"
              role="checkbox"
              aria-checked={keep}
              aria-label={t(`Keep piece ${index + 1}`, `Incluir pieza ${index + 1}`)}
              onClick={() => toggle(p)}
            />
            {keep ? (
              <input
                key={fileName}
                className="nm"
                defaultValue={fileName.slice(0, -4)}
                aria-label={t(
                  `File name of piece ${index + 1}`,
                  `Nombre del archivo de la pieza ${index + 1}`,
                )}
                spellCheck={false}
                size={Math.max(8, fileName.length - 4)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const name = cleanName(e.target.value);
                  if (name !== fileName.slice(0, -4)) rename(id, name);
                  e.target.value = name || fileName.slice(0, -4);
                }}
              />
            ) : (
              <span className="nm">
                {p.empty ? t("Empty", "Vacía") : t("Left out", "Excluida")}
              </span>
            )}
          </div>
        );
      })}
      {hidden.length > 0 && (
        <div className="pc sp">
          <button onClick={bring}>
            {hidden.length} {t("specks left out", "motas excluidas")}
            <br />
            <u>{t("Bring them", "Incluirlas")}</u>
          </button>
        </div>
      )}
    </section>
  );
}
