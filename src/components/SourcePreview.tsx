import type { CSSProperties, MouseEvent } from "react";

import { rgbToHex } from "@/lib/colors";
import type { GridCell, ProcessedImage } from "@/types";

interface SourcePreviewProps {
  activeId: number | null;
  image: HTMLImageElement;
  onPick: (hex: string) => void;
  picking: boolean;
  slices: ProcessedImage[];
  strays: GridCell[];
}

export const SourcePreview = ({
  activeId,
  image,
  onPick,
  picking,
  slices,
  strays,
}: SourcePreviewProps) => {
  const { naturalHeight: height, naturalWidth: width } = image;

  const handlePick = (event: MouseEvent<HTMLDivElement>) => {
    if (!picking) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(
      width - 1,
      Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * width)),
    );
    const y = Math.min(
      height - 1,
      Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * height)),
    );
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    const context = probe.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
    onPick(rgbToHex(red, green, blue));
  };

  return (
    <section aria-label="Source image with cuts" className="preview" id="preview-section">
      <div
        className={`frame checkerboard ${picking ? "is-picking" : ""}`}
        onClick={handlePick}
        style={{ "--ratio": width / height } as CSSProperties}
      >
        <img
          alt="Source"
          draggable={false}
          src={image.src}
          style={{ imageRendering: width * height <= 512 * 512 ? "pixelated" : "auto" }}
        />
        {picking ? null : (
          <div aria-hidden="true" className="cuts">
            {slices.map((slice) =>
              slice.sourceBounds ? (
                <div
                  className={`cut ${slice.id === activeId ? "is-active" : ""}`}
                  key={slice.id}
                  style={{
                    left: `${(slice.sourceBounds.x / width) * 100}%`,
                    top: `${(slice.sourceBounds.y / height) * 100}%`,
                    width: `${(slice.sourceBounds.w / width) * 100}%`,
                    height: `${(slice.sourceBounds.h / height) * 100}%`,
                  }}
                >
                  <span>{slice.id + 1}</span>
                </div>
              ) : null,
            )}
            {strays.map((stray, index) => (
              <div
                className="stray"
                key={`${stray.x}-${stray.y}-${index}`}
                style={{
                  left: `${(stray.x / width) * 100}%`,
                  top: `${(stray.y / height) * 100}%`,
                  width: `${(stray.w / width) * 100}%`,
                  height: `${(stray.h / height) * 100}%`,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <p className="preview-note">
        {picking
          ? "Click the background to sample its color · Esc cancels"
          : `${width} × ${height} px${strays.length ? ` · ${strays.length} ${strays.length === 1 ? "stray" : "strays"} excluded` : ""}`}
      </p>
    </section>
  );
};
