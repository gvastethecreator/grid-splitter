import { useRef } from "react";
import boxer from "@/assets/boxer.webp";
import gym from "@/assets/gym-things.webp";

export function EmptyState({
  onFile,
  error,
  dragging,
  onError,
}: {
  onFile: (file: File) => void;
  error: string;
  dragging: boolean;
  onError: (text: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  async function sample(url: string, name: string) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error();
      onFile(new File([await response.blob()], name, { type: "image/webp" }));
    } catch {
      onError("Could not open the example. Try again or choose a picture.");
    }
  }
  return (
    <main className="mat em" data-drag={dragging || undefined}>
      <h1>
        Drop a picture.
        <br />
        Cut it. Keep the pieces.
      </h1>
      <p>PNG, JPG or WebP, up to 10 MB. You can paste it too.</p>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="Drop an image, paste it, or choose a file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <div>
        <button className="go" onClick={() => input.current?.click()}>
          Choose a picture
        </button>
        <button className="ln" onClick={() => sample(boxer, "boxer.webp")}>
          Try a sprite sheet
        </button>
        <button className="ln" onClick={() => sample(gym, "gym-things.webp")}>
          Try loose things
        </button>
      </div>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
    </main>
  );
}
