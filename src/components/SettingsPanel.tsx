import { Pipette, RotateCcw, Wand2 } from "lucide-react";
import type { ChangeEvent } from "react";

import { NumberControl } from "@/components/ui/NumberControl";
import { SliderControl } from "@/components/ui/SliderControl";
import { Toggle } from "@/components/ui/Toggle";
import { PALETTE_PRESETS } from "@/config/palettePresets";
import { normalizeHexColor } from "@/lib/colors";
import { ProcessingStatus, type SplitOptions, type SpriteDetectOptions } from "@/types";

interface SettingsPanelProps {
  cutCount: number;
  error: string;
  imagePalette: string[];
  isPicking: boolean;
  onChange: (changes: Partial<SplitOptions>) => void;
  onGridChange: (changes: Pick<SplitOptions, "cols" | "rows">) => void;
  onPickToggle: () => void;
  onRedetect: () => void;
  onRetry: () => void;
  options: SplitOptions;
  status: ProcessingStatus;
}

export const SettingsPanel = ({
  cutCount,
  error,
  imagePalette,
  isPicking,
  onChange,
  onGridChange,
  onPickToggle,
  onRedetect,
  onRetry,
  options,
  status,
}: SettingsPanelProps) => {
  const isGrid = options.mode !== "dynamic";
  const paletteName =
    PALETTE_PRESETS.find((preset) => preset.colors === options.pixelSnappingPalette)?.name ??
    "Auto";
  const setSprites = (changes: Partial<SpriteDetectOptions>) =>
    onChange({ sprites: { ...options.sprites, ...changes } });

  const handleColor = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.trim();
    if (/^#?[0-9A-Fa-f]{0,6}$/.test(raw)) {
      onChange({ bgRemoveColor: normalizeHexColor(raw || "#000000") });
    }
  };

  const handlePalette = (name: string) => {
    const preset = PALETTE_PRESETS.find((item) => item.name === name);
    if (!preset) return;
    onChange(
      name === "Auto"
        ? { pixelSnappingPalette: undefined, pixelSnappingQuantize: true }
        : { pixelSnappingPalette: preset.colors, pixelSnappingQuantize: false },
    );
  };

  return (
    <aside aria-label="Settings" className="settings">
      {status === ProcessingStatus.ERROR ? (
        <div className="error-box" role="alert">
          <p>{error}</p>
          <button className="quiet" onClick={onRetry} type="button">
            <RotateCcw aria-hidden="true" size={14} />
            Retry processing
          </button>
        </div>
      ) : null}

      {isGrid ? (
        <section>
          <h2>Grid</h2>
          <div className="pair">
            <NumberControl
              label="Rows"
              max={32}
              min={1}
              onChange={(rows) => onGridChange({ rows, cols: options.cols })}
              value={options.rows}
            />
            <NumberControl
              label="Columns"
              max={32}
              min={1}
              onChange={(cols) => onGridChange({ rows: options.rows, cols })}
              value={options.cols}
            />
          </div>
          <button className="quiet wide" onClick={onRedetect} type="button">
            <Wand2 aria-hidden="true" size={14} />
            Detect grid
          </button>
          <SliderControl
            label="Auto crop"
            max={100}
            min={0}
            onChange={(threshold) => onChange({ threshold })}
            suffix="%"
            value={options.threshold}
          />
        </section>
      ) : (
        <section>
          <h2>Sprites</h2>
          <div aria-label="Sprite count" className="segmented compact" role="group">
            <button
              aria-pressed={options.spriteCount === 0}
              onClick={() => onChange({ spriteCount: 0 })}
              type="button"
            >
              Auto
            </button>
            <button
              aria-pressed={options.spriteCount > 0}
              onClick={() =>
                onChange({ spriteCount: options.spriteCount || Math.max(1, cutCount) })
              }
              type="button"
            >
              Manual
            </button>
          </div>
          {options.spriteCount > 0 ? (
            <NumberControl
              label="Count"
              max={256}
              min={1}
              onChange={(spriteCount) => onChange({ spriteCount })}
              value={options.spriteCount}
            />
          ) : null}
          <p className="hint">
            {options.spriteCount === 0
              ? "Every solid shape becomes a sprite."
              : "The largest shapes become sprites; the rest join the nearest one."}
          </p>
          <SliderControl
            label="Padding"
            max={100}
            min={0}
            onChange={(padding) => onChange({ padding })}
            suffix="px"
            value={options.padding}
          />
          <p className="hint">
            Needs a transparent background. Use Remove background under Advanced if it is flat.
          </p>
        </section>
      )}

      <details className="advanced">
        <summary>Advanced</summary>
        {isGrid ? (
          <section>
            <SliderControl
              label="Padding"
              max={100}
              min={0}
              onChange={(padding) => onChange({ padding })}
              suffix="px"
              value={options.padding}
            />
          </section>
        ) : (
          <section>
            <h3>Detection</h3>
            <div className="pair">
              <NumberControl
                label="Solid alpha"
                max={255}
                min={1}
                onChange={(alphaHigh) => setSprites({ alphaHigh })}
                value={options.sprites.alphaHigh}
              />
              <NumberControl
                label="Soft alpha"
                max={255}
                min={1}
                onChange={(alphaLow) => setSprites({ alphaLow })}
                value={options.sprites.alphaLow}
              />
              <NumberControl
                label="Halo (px)"
                max={64}
                min={0}
                onChange={(haloRadius) => setSprites({ haloRadius })}
                value={options.sprites.haloRadius}
              />
              <NumberControl
                label="Min solid px"
                max={100000}
                min={1}
                onChange={(minStrongPixels) => setSprites({ minStrongPixels })}
                value={options.sprites.minStrongPixels}
              />
            </div>
            <p className="hint">
              Solid pixels seed a sprite. Soft pixels join it within the halo. Pieces under the
              minimum merge into a sprite within twice the halo; farther ones are strays.
            </p>
            <div className="row">
              <span>Include strays as separate cuts</span>
              <Toggle
                checked={options.includeStrays}
                label="Include strays as separate cuts"
                onChange={(includeStrays) => onChange({ includeStrays })}
              />
            </div>
          </section>
        )}

        <section>
          <div className="row">
            <h3>Remove background</h3>
            <Toggle
              checked={options.bgRemoveEnabled}
              label="Enable chroma key"
              onChange={(bgRemoveEnabled) => onChange({ bgRemoveEnabled })}
            />
          </div>
          {options.bgRemoveEnabled ? (
            <>
              <div className="row">
                <label className="color-field">
                  <span style={{ backgroundColor: options.bgRemoveColor }} />
                  <input
                    aria-label="Chroma key target color"
                    maxLength={7}
                    onChange={handleColor}
                    value={options.bgRemoveColor.replace("#", "")}
                  />
                </label>
                <button
                  aria-label="Sample color from image"
                  aria-pressed={isPicking}
                  className="quiet"
                  onClick={onPickToggle}
                  type="button"
                >
                  <Pipette aria-hidden="true" size={14} />
                  Pick
                </button>
              </div>
              <div className="swatches">
                {imagePalette.map((color) => (
                  <button
                    aria-label={`Use ${color.toUpperCase()} as chroma key color`}
                    key={color}
                    onClick={() => onChange({ bgRemoveColor: color })}
                    style={{ backgroundColor: color }}
                    type="button"
                  />
                ))}
              </div>
              <SliderControl
                label="Tolerance"
                max={100}
                min={0}
                onChange={(bgRemoveTolerance) => onChange({ bgRemoveTolerance })}
                suffix="%"
                value={options.bgRemoveTolerance}
              />
              <SliderControl
                label="Smoothing"
                max={100}
                min={0}
                onChange={(bgRemoveSmoothness) => onChange({ bgRemoveSmoothness })}
                suffix="%"
                value={options.bgRemoveSmoothness}
              />
              <SliderControl
                label="Spill removal"
                max={100}
                min={0}
                onChange={(bgRemoveSpill) => onChange({ bgRemoveSpill })}
                suffix="%"
                value={options.bgRemoveSpill}
              />
            </>
          ) : null}
        </section>

        <section>
          <div className="row">
            <h3>Pixel snapping</h3>
            <Toggle
              checked={options.pixelSnappingEnabled}
              label="Enable pixel snapping"
              onChange={(pixelSnappingEnabled) => onChange({ pixelSnappingEnabled })}
            />
          </div>
          {options.pixelSnappingEnabled ? (
            <>
              <SliderControl
                label="Resolution"
                max={1024}
                min={16}
                onChange={(pixelSnappingSize) => onChange({ pixelSnappingSize })}
                suffix="px"
                value={options.pixelSnappingSize}
              />
              <label className="select-field">
                Palette
                <select
                  aria-label="Palette"
                  onChange={(event) => handlePalette(event.target.value)}
                  value={paletteName}
                >
                  {PALETTE_PRESETS.map((preset) => (
                    <option key={preset.name} value={preset.name}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </label>
              {paletteName === "Auto" ? (
                <>
                  <div className="row">
                    <span>Limit colors</span>
                    <Toggle
                      checked={options.pixelSnappingQuantize}
                      label="Enable palette quantization"
                      onChange={(pixelSnappingQuantize) => onChange({ pixelSnappingQuantize })}
                    />
                  </div>
                  {options.pixelSnappingQuantize ? (
                    <SliderControl
                      label="Maximum colors"
                      max={256}
                      min={2}
                      onChange={(pixelSnappingColors) => onChange({ pixelSnappingColors })}
                      value={options.pixelSnappingColors}
                    />
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
        </section>
      </details>
    </aside>
  );
};
