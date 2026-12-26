import { useEffect, useState } from "react";
import type { Piece } from "@/hooks/useCutter";
import type { Alignment } from "@/types";
import { SliderControl } from "./ui/SliderControl";
import { downloadDataUrl } from "@/lib/download";

type Props = {
  selected?: Piece;
  pieces: Piece[];
  pixel: boolean;
  playing: boolean;
  align: Alignment;
  toggle: () => void;
  pending: boolean;
  notify: (s: string) => void;
};
export function PieceViewer({
  selected,
  pieces,
  pixel,
  playing,
  align,
  toggle,
  pending,
  notify,
}: Props) {
  const [fps, setFps] = useState(8);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!playing) {
      setFrame(0);
      return;
    }
    const timer = window.setInterval(() => setFrame((f) => f + 1), 1000 / fps);
    return () => clearInterval(timer);
  }, [fps, playing]);
  const index = frame % Math.max(1, pieces.length);
  const current = playing ? pieces[index] : selected;
  const group = playing ? pieces : current ? [current] : [];
  const w = Math.max(1, ...group.map((i) => i.width)),
    h = Math.max(1, ...group.map((i) => i.height));
  return (
    <>
      <div className="vw">
        {current && (
          <div
            className="frame"
            data-play={playing || undefined}
            style={{
              width: `min(100cqw - 28px, (100cqh - 28px) * ${w / h})`,
              aspectRatio: `${w}/${h}`,
              alignItems: align === "bottom" ? "end" : align === "top" ? "start" : "center",
            }}
          >
            <img
              src={current.dataUrl}
              alt={current.fileName}
              draggable={false}
              style={{
                width: (current.width / w) * 100 + "%",
                imageRendering: pixel || Math.max(w, h) <= 48 ? "pixelated" : "auto",
              }}
            />
          </div>
        )}
        {playing && (
          <span>
            {index + 1} of {pieces.length}
          </span>
        )}
      </div>
      <div className="vb">
        <button className="ln pl" title="Space" disabled={!pieces.length} onClick={toggle}>
          {playing ? "Stop" : "Play them"}
        </button>
        {playing ? (
          <SliderControl
            label="Frames a second"
            min={1}
            max={24}
            value={fps}
            suffix=" a second"
            onChange={setFps}
          />
        ) : (
          <>
            <span className="dim">{selected && `${selected.width} × ${selected.height} px`}</span>
            <button
              className="ln"
              title={selected?.fileName}
              disabled={pending || !selected}
              onClick={() => {
                if (!selected) return;
                downloadDataUrl(selected.dataUrl, selected.fileName);
                notify(selected.fileName + " saved");
              }}
            >
              Save this one
            </button>
          </>
        )}
      </div>
    </>
  );
}
