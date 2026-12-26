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
        label="Trim empty edges"
        checked={!!o.threshold}
        onChange={(on) => update({ threshold: on ? 30 : 0 })}
      >
        {slider("threshold", "How much counts as empty", 1, "%")}
      </Toggle>
      <Toggle
        label="Same size for all"
        checked={!!o.sameSize}
        onChange={(on) => update({ sameSize: on ? { align: now.align } : undefined })}
      >
        <div className="al" role="group" aria-label="Line them up by">
          {(
            [
              ["bottom", "By the feet"],
              ["center", "Centered"],
              ["top", "By the head"],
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
        label="Space around"
        checked={!!o.padding}
        onChange={(on) => update({ padding: on ? 8 : 0 })}
      >
        {slider("padding", "Pixels", 1)}
      </Toggle>
      <Toggle
        label="Remove the background"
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
              aria-label={"Remove " + color}
              onClick={() => update({ bgRemoveColor: color })}
            />
          ))}
          <button className="ln" onClick={pick}>
            Pick it
          </button>
        </div>
        <label className="nf">
          Color
          <input
            aria-label="Color to remove"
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
        {slider("bgRemoveTolerance", "Reach")}
        {slider("bgRemoveSmoothness", "Soft edge")}
        {slider("bgRemoveSpill", "Color left on edges")}
      </Toggle>
      <Toggle
        label="Pixel art"
        checked={o.pixelSnappingEnabled}
        onChange={(pixelSnappingEnabled) => update({ pixelSnappingEnabled })}
      >
        <NumberControl
          label="Longest side"
          min={16}
          max={1024}
          value={o.pixelSnappingSize}
          onChange={(v) => update({ pixelSnappingSize: v }, "size")}
        />
        <label className="nf">
          Colors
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
            label="Limit colors"
            checked={o.pixelSnappingQuantize}
            onChange={(pixelSnappingQuantize) => update({ pixelSnappingQuantize })}
          >
            <NumberControl
              label="Most colors"
              min={2}
              max={256}
              value={o.pixelSnappingColors}
              onChange={(v) => update({ pixelSnappingColors: v }, "colors")}
            />
          </Toggle>
        )}
      </Toggle>
      {o.mode === "dynamic" && (
        <Toggle label="Fine-tune the shapes" checked={fine} onChange={setFine}>
          {shape("alphaHigh", "Solid from alpha", 1, 255)}
          {shape("alphaLow", "Soft from alpha", 1, 255)}
          {shape("haloRadius", "Halo, px", 0, 64)}
          {shape("minStrongPixels", "Smallest shape, px", 1, 100000)}
        </Toggle>
      )}
    </>
  );
}
