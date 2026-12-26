import { offsetY } from "./grid";
import type { Alignment, ProcessedImage } from "@/types";
import { zipSync } from "fflate";

export const createSliceFileName = (index: number): string =>
  `slice_${String(index + 1).padStart(2, "0")}.png`;

export const createZipFileName = (sourceName: string): string =>
  `${sourceName.replace(/\.[^.]+$/, "") || "image"}-slices.zip`;

export const downloadDataUrl = (dataUrl: string, fileName: string): void => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
};

/** Packs every slice into one ZIP. PNG is already compressed, so entries are stored as-is. */
export const zipSlices = async (
  slices: { id: number; dataUrl: string; fileName?: string }[],
): Promise<Uint8Array> => {
  const entries = await Promise.all(
    slices.map(async (slice) => {
      const response = await fetch(slice.dataUrl);
      return [
        slice.fileName ?? createSliceFileName(slice.id),
        new Uint8Array(await response.arrayBuffer()),
      ] as const;
    }),
  );
  return zipSync(Object.fromEntries(entries), { level: 0 });
};

export const downloadZip = (bytes: Uint8Array, fileName: string): void => {
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/zip" }));
  downloadDataUrl(url, fileName);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

export const createStripFileName = (name: string) =>
  createZipFileName(name).replace(/-slices\.zip$/, "-strip.png");

export const cleanName = (value: string) =>
  value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\.png$/i, "")
    .trim();

export async function downloadStrip(images: ProcessedImage[], fileName: string, align: Alignment) {
  const w = Math.max(...images.map((i) => i.width)),
    h = Math.max(...images.map((i) => i.height));
  const width = w * images.length;
  if (width > 32767 || width * h > 8192 * 4096)
    throw new Error("This strip is too large. Use separate files or reduce the longest side.");
  const canvas = new OffscreenCanvas(width, h);
  const ctx = canvas.getContext("2d")!;
  for (const [index, piece] of images.entries()) {
    const bitmap = await createImageBitmap(await (await fetch(piece.dataUrl)).blob());
    ctx.drawImage(
      bitmap,
      w * index + Math.round((w - piece.width) / 2),
      offsetY(h, piece.height, align),
    );
    bitmap.close();
  }
  const url = URL.createObjectURL(await canvas.convertToBlob({ type: "image/png" }));
  downloadDataUrl(url, fileName);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { w, h };
}
