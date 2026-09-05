import { useCallback, useState, type ChangeEvent, type DragEvent } from "react";

import { ImageIcon, Upload } from "lucide-react";

import { validateImageFile } from "@/lib/files";

interface ImageUploaderProps {
  onImageSelected: (file: File) => void;
  onInvalidFile: (reason: string) => void;
}

export const ImageUploader = ({ onImageSelected, onInvalidFile }: ImageUploaderProps) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      const file = fileList?.[0];
      if (!file) {
        return;
      }

      const validation = validateImageFile(file);
      if (!validation.valid) {
        onInvalidFile(validation.reason ?? "Invalid file.");
        return;
      }

      onImageSelected(file);
    },
    [onImageSelected, onInvalidFile],
  );

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragOver(false);
      handleFiles(event.dataTransfer.files);
    },
    [handleFiles],
  );

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    event.target.value = "";
  };

  return (
    <div
      className={`relative mx-auto flex aspect-video w-full max-w-xl flex-col items-center justify-center rounded-[28px] border border-dashed px-6 transition ${
        isDragOver
          ? "border-[var(--color-accent)] bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)] shadow-[0_0_0_1px_var(--color-accent)]"
          : "border-[var(--color-border-soft)] bg-[var(--color-surface-panel)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-elevated)]"
      }`}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        id="file-upload"
        onChange={handleChange}
        type="file"
      />

      <label
        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-4 text-center"
        htmlFor="file-upload"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] text-[var(--color-accent)] shadow-[var(--shadow-soft)]">
          {isDragOver ? <ImageIcon className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text-primary)]">
            Drop an image here or choose a file
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            JPG, PNG, or WEBP · up to 10 MB.
          </p>
        </div>
      </label>
    </div>
  );
};
