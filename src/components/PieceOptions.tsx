import { useText } from "@/Language";
import { useState } from "react";
import { PALETTE_PRESETS } from "@/config/palettePresets";
import type { Cutter } from "@/hooks/useCutter";
import { normalizeHexColor } from "@/lib/colors";
import type { SpriteDetectOptions } from "@/types";
import { SliderControl } from "./ui/SliderControl";
import { NumberControl } from "./ui/NumberControl";
import { Toggle } from "./ui/Toggle";

export function PieceOptions({
  cutter: c,
  colors,
  pick,
}: {
  cutter: Cutter;
  colors: string[];
  pick: () => void;
}) {
  const t = useText();
  const { options: o, now, edit, update, find } = c;
  const [fine, setFine] = useState(false);
  const slider = (
    key: "threshold" | "padding" | "bgRemoveTolerance" | "bgRemoveSmoothness" | "bgRemoveSpill",
    label: string,
    min = 0,
    suffix = "",
  ) => (
    <SliderControl
      label={label}
      value={o[key]}
      min={min}
      max={100}
      suffix={suffix}
      onChange={(v) => update({ [key]: v }, key)}
    />
  );
  const shape = (key: keyof SpriteDetectOptions, label: string, min: number, max: number) => (
    <NumberControl
      label={label}
      value={o.sprites[key]}
      min={min}
      max={max}
      onChange={(v) =>
        find("dynamic", { spriteCount: o.spriteCount, sprites: { ...o.sprites, [key]: v } })
      }
    />
  );
  const palette = PALETTE_PRESETS.find((p) => p.colors === o.pixelSnappingPalette);
  return (
    <>
      <Toggle
        label={t("Trim empty edges", "Recortar bordes vacíos")}
        checked={!!o.threshold}
        onChange={(on) => update({ threshold: on ? 30 : 0 })}
      >
        {slider("threshold", t("How much counts as empty", "Umbral de transparencia"), 1, "%")}
      </Toggle>
      <Toggle
        label={t("Same size for all", "Igualar tamaños")}
        checked={!!o.sameSize}
        onChange={(on) => update({ sameSize: on ? { align: now.align } : undefined })}
      >
        <div className="al" role="group" aria-label={t("Line them up by", "Alinear por")}>
          {(
            [
              ["bottom", t("By the feet", "Abajo")],
              ["center", t("Centered", "Centro")],
              ["top", t("By the head", "Arriba")],
            ] as const
          ).map(([align, label]) => (
            <button
              key={align}
              aria-pressed={now.align === align}
              onClick={() => edit({ align, options: { ...o, sameSize: { align } } })}
            >
              {label}
            </button>
          ))}
        </div>
      </Toggle>
      <Toggle
        label={t("Space around", "Margen")}
        checked={!!o.padding}
        onChange={(on) => update({ padding: on ? 8 : 0 })}
      >
        {slider("padding", t("Pixels", "Píxeles"), 1)}
      </Toggle>
      <Toggle
        label={t("Remove the background", "Quitar fondo")}
        checked={o.bgRemoveEnabled}
        onChange={(on) => {
          if (!on && o.mode === "dynamic") find("auto", { bgRemoveEnabled: false });
          else update({ bgRemoveEnabled: on });
        }}
      >
        <div className="dots">
          {[...new Set([o.bgRemoveColor, ...colors])].slice(0, 6).map((color) => (
            <button
              key={color}
              style={{ backgroundColor: color }}
              aria-pressed={color === o.bgRemoveColor}
              aria-label={t("Remove ", "Quitar ") + color}
              onClick={() => update({ bgRemoveColor: color })}
            />
          ))}
          <button className="ln" onClick={pick}>
            {t("Pick it", "Elegir")}
          </button>
        </div>
        <label className="nf">
          Color
          <input
            aria-label={t("Color to remove", "Color que querés quitar")}
            key={o.bgRemoveColor}
            defaultValue={o.bgRemoveColor}
            onBlur={(e) => {
              const value = e.target.value;
              e.target.value = /^#?([\da-f]{3}|[\da-f]{6})$/i.test(value)
                ? normalizeHexColor(value)
                : o.bgRemoveColor;
              if (e.target.value !== o.bgRemoveColor) update({ bgRemoveColor: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </label>
        {slider("bgRemoveTolerance", t("Reach", "Tolerancia"))}
        {slider("bgRemoveSmoothness", t("Soft edge", "Suavizado"))}
        {slider("bgRemoveSpill", t("Color left on edges", "Color residual en los bordes"))}
      </Toggle>
      <Toggle
        label="Pixel art"
        checked={o.pixelSnappingEnabled}
        onChange={(pixelSnappingEnabled) => update({ pixelSnappingEnabled })}
      >
        <NumberControl
          label={t("Longest side", "Lado más largo")}
          min={16}
          max={1024}
          value={o.pixelSnappingSize}
          onChange={(v) => update({ pixelSnappingSize: v }, "size")}
        />
        <label className="nf">
          {t("Colors", "Colores")}
          <select
            value={palette?.name ?? "Auto"}
            onChange={(e) => {
              const colors = PALETTE_PRESETS.find((p) => p.name === e.target.value)?.colors;
              update({ pixelSnappingPalette: colors?.length ? colors : undefined });
            }}
          >
            {PALETTE_PRESETS.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
        {palette ? (
          <div className="stp">
            {palette.colors.map((color, i) => (
              <i key={i} style={{ background: color }} />
            ))}
          </div>
        ) : (
          <Toggle
            label={t("Limit colors", "Limitar colores")}
            checked={o.pixelSnappingQuantize}
            onChange={(pixelSnappingQuantize) => update({ pixelSnappingQuantize })}
          >
            <NumberControl
              label={t("Most colors", "Máximo de colores")}
              min={2}
              max={256}
              value={o.pixelSnappingColors}
              onChange={(v) => update({ pixelSnappingColors: v }, "colors")}
            />
          </Toggle>
        )}
      </Toggle>
      {o.mode === "dynamic" && (
        <Toggle
          label={t("Fine-tune the shapes", "Ajustar las formas")}
          checked={fine}
          onChange={setFine}
        >
          {shape("alphaHigh", t("Solid from alpha", "Alfa mínimo opaco"), 1, 255)}
          {shape("alphaLow", t("Soft from alpha", "Alfa mínimo suave"), 1, 255)}
          {shape("haloRadius", t("Halo, px", "Halo en px"), 0, 64)}
          {shape("minStrongPixels", t("Smallest shape, px", "Tamaño mínimo en px"), 1, 100000)}
        </Toggle>
      )}
    </>
  );
}
