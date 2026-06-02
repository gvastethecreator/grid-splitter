export const createSliceFileName = (index: number): string => `slice_${index + 1}.png`;

export const downloadDataUrl = (dataUrl: string, fileName: string): void => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
};
