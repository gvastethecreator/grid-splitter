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
export const zipSlices = async (slices: { id: number; dataUrl: string }[]): Promise<Uint8Array> => {
  const entries = await Promise.all(
    slices.map(async (slice) => {
      const response = await fetch(slice.dataUrl);
      return [createSliceFileName(slice.id), new Uint8Array(await response.arrayBuffer())] as const;
    }),
  );
  return zipSync(Object.fromEntries(entries), { level: 0 });
};

export const downloadZip = (bytes: Uint8Array, fileName: string): void => {
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/zip" }));
  downloadDataUrl(url, fileName);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
