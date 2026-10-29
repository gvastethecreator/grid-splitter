import { Upload } from "lucide-react";
import type { ChangeEvent } from "react";

interface ImageUploaderProps {
  isDragging: boolean;
  onFile: (file: File) => void;
}

/** The drop target itself is the window (see useImageIntake); this is the visible zone and file input. */
export const ImageUploader = ({ isDragging, onFile }: ImageUploaderProps) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  };

  return (
    <div className={`drop-zone ${isDragging ? "is-dragging" : ""}`}>
      <input
        accept="image/png,image/jpeg,image/webp"
        className="visually-hidden"
        id="file-upload"
        onChange={handleChange}
        type="file"
      />
      <label htmlFor="file-upload">
        <Upload aria-hidden="true" size={28} strokeWidth={1.5} />
        <strong>Drop an image, paste it, or choose a file</strong>
        <span>Ctrl V / ⌘ V to paste</span>
      </label>
    </div>
  );
};
