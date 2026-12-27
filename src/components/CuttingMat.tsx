import { useText } from "@/Language";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { Cutter } from "@/hooks/useCutter";
import {
  aim,
  canJoin,
  cross,
  inside,
  join,
  lengthKey,
  limits,
  moveSeam,
  nearby,
  seams,
  slice,
  type Axis,
  type Knife,
  type Point,
  type Seam,
} from "@/lib/cuts";
import { clamp } from "@/lib/grid";
import { rgbToHex } from "@/lib/colors";
import { MatImage, type View } from "./MatImage";

type Props = {
  cutter: Cutter;
  image: HTMLImageElement;
  selected?: number;
  select: (id: number) => void;
  one: boolean;
  dragging: boolean;
  pick: boolean;
  picked: (color: string) => void;
  notify: (text: string) => void;
  children: ReactNode;
};
type Drag = { id: number; seam?: Seam; position?: number };
type Tool = { knife?: Knife | null; seam?: Seam; point?: Point };

export function CuttingMat({
  cutter,
  image,
  selected,
  select,
  one,
  dragging,
  pick,
  picked,
  notify,
  children,
}: Props) {
  const t = useText();
  const mat = useRef<HTMLElement>(null);
  const { naturalWidth: w, naturalHeight: h } = image;
  const full = { x: 0, y: 0, w, h };
  const { options, result, keep, update } = cutter;
  const shapes = options.mode === "dynamic";
  const rects = options.rects ?? result?.rects;
  const list = useMemo(() => seams(rects ?? []), [rects]);
  const numbers = useMemo(() => new Map(keep.map((p, i) => [p.id, i + 1])), [keep]);
  const [v, setView] = useState<View>({ x: 0, y: 0, width: 0, height: 0, s: 1, mobile: false });
  const [tool, setTool] = useState<Tool>({});
  const forced = useRef<Axis | undefined>(undefined);
  const [direction, setDirection] = useState<Axis>();
  const drag = useRef<Drag | null>(null);
  const last = useRef<Knife | null>(null);
  const { knife, seam } = tool;
  const local = one || shapes;
  const target = rects?.find((r) => r.id === selected);
  useLayoutEffect(() => {
    const element = mat.current!;
    const fit = () => {
      const mobile = window.innerWidth <= 860;
      const { clientWidth: width, clientHeight: height } = element;
      const s = Math.max(
        0.001,
        Math.min(4, (width - (mobile ? 28 : 92)) / w, (height - (mobile ? 28 : 88)) / h),
      );
      setView({
        x: Math.round((width - w * s) / 2),
        y: Math.round((height - h * s) / 2),
        width: w * s,
        height: h * s,
        s,
        mobile,
      });
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [w, h]);
  useLayoutEffect(() => {
    drag.current = null;
    forced.current = undefined;
    setTool({});
  }, [rects, local, pick]);
  function position(event: { clientX: number; clientY: number }) {
    const bounds = mat.current!.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - v.x) / v.s,
      y: (event.clientY - bounds.top - v.y) / v.s,
    };
  }
  function inspect(point: Point): Tool {
    if (pick || !rects || !inside(full, point)) return {};
    const boundary = nearby(list, point, v.s);
    if (boundary) return { seam: boundary, point };
    const piece = local
      ? rects.findLast((r) => inside(r, point) && (!r.speck || r.keep))
      : undefined;
    if (local && !piece) return {};
    const axis = forced.current ?? direction;
    const k = aim(point, piece ?? full, v.s, result?.gaps?.[piece?.id ?? 0], axis, piece?.id);
    if (
      k?.snapped &&
      list.some(
        (q) =>
          q.ax === k.ax && q.p === k.p && point[cross(q.ax)] >= q.a && point[cross(q.ax)] <= q.b,
      )
    ) {
      return { point, knife: aim(point, k.rect, v.s, undefined, k.ax, k.only) };
    }
    return { point, knife: k };
  }
  function cut(k: Knife) {
    if (!rects) return;
    const next = slice(rects, k);
    if (next.length === rects.length) {
      notify("There is already a cut here");
      return;
    }
    const piece = next.find((r) => r[k.ax] === k.p && (k.only === undefined || inside(k.rect, r)));
    if (piece) select(piece.id);
    last.current = k;
    update({ rects: next });
    setTool({});
    notify(`Cut at ${k.p} px. ${next.length} pieces`);
  }
  function merge(q: Seam) {
    if (!rects) return;
    if (!canJoin(rects, q)) {
      notify("These pieces do not line up, so they cannot be joined");
      return;
    }
    const next = join(rects, q);
    const paired = next.find((r) => q.left.has(r.id) && (!target || inside(r, target)));
    if (paired) select(paired.id);
    setTool({});
    last.current = null;
    update({ rects: next });
    notify(`Joined. ${next.length} pieces`);
  }
  function choose(point: Point) {
    if (!inside(full, point)) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, -Math.floor(point.x), -Math.floor(point.y));
    const d = ctx.getImageData(0, 0, 1, 1).data;
    if (d[3]) picked(rgbToHex(d[0]!, d[1]!, d[2]!));
    else notify("That pixel is transparent. Pick a solid color.");
  }
  function down(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !e.isPrimary || !rects || (e.target as HTMLElement).closest("button"))
      return;
    const point = position(e);
    if (pick) {
      choose(point);
      return;
    }
    const active = inspect(point);
    setTool(active);
    if (!active.seam && !active.knife) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, seam: active.seam };
  }
  function move(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || !rects || pick) return;
    const d = drag.current;
    if (!d && ((e.target as HTMLElement).closest("button") || e.pointerType === "touch")) return;
    const point = position(e);
    if (d?.seam) {
      const q = d.seam;
      if (d.position !== undefined || Math.abs(point[q.ax] - q.p) * v.s > 3) {
        d.position = clamp(Math.round(point[q.ax]), ...limits(rects, q));
        setTool({ seam: { ...q, p: d.position }, point });
      }
    } else if (d && tool.knife) {
      const k = tool.knife;
      const aimed = aim(point, k.rect, v.s, result?.gaps?.[k.only ?? 0], k.ax, k.only);
      const onCut = aimed?.snapped && list.some((q) => q.ax === k.ax && q.p === aimed.p);
      setTool({
        knife: inside(k.rect, point)
          ? onCut
            ? aim(point, k.rect, v.s, undefined, k.ax, k.only)
            : aimed
          : null,
        point,
      });
    } else setTool(inspect(point));
  }
  function up(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !rects) return;
    drag.current = null;
    if (d.seam) {
      if (d.position !== undefined) {
        if (d.position !== d.seam.p) {
          update({ rects: moveSeam(rects, d.seam, d.position) });
          notify(`Moved to ${d.position} px`);
        }
        setTool({});
      } else setTool({ seam: d.seam, point: position(e) });
    } else if (knife) cut(knife);
  }
  function turn() {
    if (!knife) return;
    const ax = cross(knife.ax),
      r = knife.rect;
    forced.current = ax;
    const point = tool.point ?? { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    setTool({ knife: aim(point, r, v.s, result?.gaps?.[knife.only ?? 0], ax, knife.only), point });
  }
  const hoverTurn = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (
      !knife ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.key.toLowerCase() !== "r"
    )
      return;
    if (event.target instanceof HTMLElement && event.target.matches("input,textarea,select"))
      return;
    turn();
  });
  useEffect(() => {
    const rotate = (event: globalThis.KeyboardEvent) => hoverTurn(event);
    window.addEventListener("keydown", rotate);
    return () => window.removeEventListener("keydown", rotate);
  }, []);
  function keyboard(e: KeyboardEvent<HTMLElement>) {
    if (e.target !== mat.current || !rects || pick || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const arrows: Record<string, [Axis, number]> = {
      arrowleft: ["x", -1],
      arrowright: ["x", 1],
      arrowup: ["y", -1],
      arrowdown: ["y", 1],
    };
    const direction = arrows[key];
    if (!direction && !["enter", "delete", "backspace", "r"].includes(key)) return;
    e.preventDefault();
    if (key === "delete" || key === "backspace") {
      const k = knife ?? last.current;
      const middle = target ?? full;
      const nearest =
        seam ??
        list
          .filter(
            (q) =>
              (!k || q.ax === k.ax) &&
              (!local || !target || q.left.has(target.id) || q.right.has(target.id)),
          )
          .sort((a, b) => {
            const distance = (q: Seam) =>
              Math.abs((k?.p ?? middle[q.ax] + middle[lengthKey(q.ax)] / 2) - q.p);
            return distance(a) - distance(b);
          })[0];
      if (nearest) merge(nearest);
      else notify("There is no cut to join");
      return;
    }
    if (key === "enter") {
      if (knife) cut(knife);
      else {
        const r = local && target ? target : full;
        if (r.w > 1)
          cut({
            ax: "x",
            p: Math.round(r.x + r.w / 2),
            rect: r,
            only: local ? target?.id : undefined,
          });
      }
      return;
    }
    if (key === "r" && knife) {
      turn();
      return;
    }
    const r = local && target ? target : full;
    const ax = direction?.[0] ?? (key === "r" ? "y" : "x");
    const len = r[lengthKey(ax)];
    if (len < 2) return;
    const start = knife?.ax === ax ? knife.p : Math.round(r[ax] + len / 2);
    const p = clamp(
      start + (direction?.[1] ?? 0) * (e.shiftKey ? 10 : 1),
      r[ax] + 1,
      r[ax] + len - 1,
    );
    setTool({ knife: { ax, p, rect: r, only: local ? target?.id : undefined } });
  }
  const d = drag.current;
  const moving = !!d?.seam && d.position !== undefined;
  const shown = moving && rects ? moveSeam(rects, d.seam!, d.position!) : (rects ?? []);
  const tag = knife ?? (moving ? seam : null);
  const point = tag ?? seam;
  const vertical = point?.ax === "x";
  const middle = seam ? (seam.a + seam.b) / 2 : 0;
  const x = v.x + (vertical ? (point?.p ?? 0) : middle) * v.s,
    y = v.y + (!vertical ? (point?.p ?? 0) : middle) * v.s;
  const box = knife?.rect ?? full;
  return (
    <main
      id="mat"
      ref={mat}
      className="mat"
      tabIndex={0}
      aria-label={t(
        "The picture. Arrow keys move the knife, R turns it, Enter cuts, Delete joins",
        "Imagen. Mové la cuchilla con las flechas, girala con R, cortá con Enter y uní con Supr",
      )}
      style={{
        cursor: pick
          ? "crosshair"
          : seam
            ? vertical
              ? "ew-resize"
              : "ns-resize"
            : knife
              ? "none"
              : "default",
      }}
      data-drag={dragging || undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null;
        setTool({});
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !drag.current) {
          forced.current = undefined;
          setTool({});
        }
      }}
      onKeyDown={keyboard}
      onContextMenu={(e) => {
        e.preventDefault();
        turn();
      }}
    >
      <MatImage
        view={v}
        url={result?.preview ?? image.src}
        rects={shown}
        dividers={moving ? seams(shown) : list}
        numbers={numbers}
        empty={result?.empty ?? []}
        selected={selected}
        shapes={shapes}
        knife={knife}
        seam={seam}
      />
      {tag && (
        <span
          className="tag"
          style={{
            left:
              "clamp(4px," +
              (vertical ? x + 10 : v.x + (box.x + box.w / 2) * v.s) +
              "px,100% - " +
              (knife?.snapped ? 158 : 90) +
              "px)",
            top:
              "clamp(4px," +
              (vertical ? v.y + (box.y + box.h) * v.s - 34 : y + 8) +
              "px,100% - 34px)",
          }}
        >
          {knife?.snapped ? t("Empty gap, ", "Espacio vacío, ") : ""}
          {tag.p} px
        </span>
      )}
      {seam && !moving && (
        <button
          className="join"
          style={{
            left: "clamp(38px," + x + "px,100% - 38px)",
            top: "clamp(24px," + y + "px,100% - 24px)",
          }}
          onClick={() => merge(seam)}
        >
          {t("Join", "Unir")}
        </button>
      )}
      {rects && !pick && (
        <div className="knife-help">
          {v.mobile ? (
            <button
              className="ln"
              onClick={() => {
                setTool({});
                setDirection(direction === "x" ? "y" : direction === "y" ? undefined : "x");
              }}
            >
              {t("Knife ·", "Cuchilla ·")}{" "}
              {direction === "x" ? "Vertical" : direction === "y" ? "Horizontal" : "Auto"}
            </button>
          ) : (
            <span>
              {t(
                "Click to cut · R to turn · Drag a cut to move it",
                "Hacé clic para cortar · Girá con R · Arrastrá un corte para moverlo",
              )}
            </span>
          )}
        </div>
      )}
      {children}
    </main>
  );
}
