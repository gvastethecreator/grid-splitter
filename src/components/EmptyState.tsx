import { Grid3X3 } from "lucide-react";

import { ImageUploader } from "@/components/ImageUploader";

interface EmptyStateProps {
  isDragging: boolean;
  onFile: (file: File) => void;
}

export const EmptyState = ({ isDragging, onFile }: EmptyStateProps) => (
  <div className="empty-state">
    <header>
      <span className="brand">
        <Grid3X3 aria-hidden="true" size={18} />
        grid<span>splitter</span>
      </span>
    </header>
    <main id="main-content">
      <h1>Split a grid or a spritesheet</h1>
      <ImageUploader isDragging={isDragging} onFile={onFile} />
      <p>PNG, JPG, or WEBP · up to 10 MB and 33 MP · never leaves this device</p>
    </main>
  </div>
);
