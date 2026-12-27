import { useText } from "@/Language";
import type { CutRect } from "@/types";
import type { Knife, Seam } from "@/lib/cuts";

export type View = {
  x: number;
  y: number;
  s: number;
  width: number;
  height: number;
  mobile: boolean;
};
type Props = {
  view: View;
  url: string;
  rects: CutRect[];
  dividers: Seam[];
  numbers: Map<number, number>;
  empty: number[];
  selected?: number;
  shapes: boolean;
  knife?: Knife | null;
  seam?: Seam;
};
export function MatImage({
  view: v,
  url,
  rects,
  dividers,
  numbers,
  empty,
  selected,
  shapes,
  knife,
  seam,
}: Props) {
  const t = useText();
  const gap = v.mobile ? 4 : 8;
  const x = (p: number) => Math.round(v.x + p * v.s),
    y = (p: number) => Math.round(v.y + p * v.s);
  const line = (q: Seam, size: number) =>
    q.ax === "x"
      ? { x: x(q.p) - size / 2, y: y(q.a), width: size, height: y(q.b) - y(q.a) }
      : { x: x(q.a), y: y(q.p) - size / 2, width: x(q.b) - x(q.a), height: size };
  const focus = rects.find((r) => r.id === selected);
  const inset = shapes ? -5 : gap / 2 + 1;
  const box = (r: CutRect, i: number) => ({
    x: x(r.x) + i,
    y: y(r.y) + i,
    width: Math.max(1, x(r.x + r.w) - x(r.x) - 2 * i),
    height: Math.max(1, y(r.y + r.h) - y(r.y) - 2 * i),
  });
  const vertical = knife?.ax === "x";
  const px = knife ? x(vertical ? knife.p : knife.rect.x) : 0,
    py = knife ? y(vertical ? knife.rect.y : knife.p) : 0;
  return (
    <>
      <img
        className="source"
        style={{
          left: v.x,
          top: v.y,
          width: v.width,
          height: v.height,
          imageRendering: v.s >= 2 ? "pixelated" : "auto",
        }}
        src={url}
        alt=""
        draggable={false}
      />
      <svg className="overlay" width="100%" height="100%" aria-hidden="true">
        {rects.map((r) => {
          const label = numbers.get(r.id),
            margin = shapes ? 2 : v.mobile ? 5 : 12;
          if (r.speck && !label) return null;
          const blank = empty.includes(r.id);
          return (
            <g key={r.id}>
              {!label && <rect {...box(r, 0)} fill="#1c1c1c" opacity={blank ? 0.91 : 0.81} />}
              {shapes && !r.speck && <rect {...box(r, -2.5)} stroke="#ffffff40" fill="none" />}
              {r.w * v.s > 18 && r.h * v.s > 18 && (
                <text
                  x={x(r.x) + margin}
                  y={y(r.y) + margin + 12}
                  className={label ? "number" : "blank"}
                >
                  {label ?? (blank && !v.mobile && r.w * v.s > 65 ? t("Empty", "Vacía") : "")}
                </text>
              )}
            </g>
          );
        })}
        {dividers.map((q) => (
          <rect
            key={q.ax + "-" + q.p + "-" + q.a + "-" + q.left.values().next().value}
            {...line(q, gap)}
            fill="#111"
          />
        ))}
        {focus && <rect {...box(focus, inset)} fill="none" stroke="white" strokeWidth="2" />}
        {seam && <rect {...line(seam, 4)} fill="white" />}
        {knife && (
          <g fill="var(--cut)" transform={`translate(${px},${py}) rotate(${vertical ? 0 : -90})`}>
            <rect
              x="-1"
              y="-14"
              width="2"
              height={(vertical ? knife.rect.h : knife.rect.w) * v.s + 28}
            />
            <path d="M-8 -24H8L0 -10Z" />
          </g>
        )}
      </svg>
    </>
  );
}
