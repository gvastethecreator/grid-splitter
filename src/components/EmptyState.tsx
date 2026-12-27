import { useText } from "@/Language";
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
  const t = useText();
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
        {t("Drop a picture.", "Soltá una imagen.")}
        <br />
        {t("Cut it. Keep the pieces.", "Cortala. Guardá las piezas.")}
      </h1>
      <p>
        {t(
          "PNG, JPG or WebP, up to 10 MB. You can paste it too.",
          "PNG, JPG o WebP de hasta 10 MB. También podés pegarla.",
        )}
      </p>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label={t(
          "Drop an image, paste it, or choose a file",
          "Soltá una imagen, pegala o elegí un archivo",
        )}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <div>
        <button className="go" onClick={() => input.current?.click()}>
          {t("Choose a picture", "Elegí una imagen")}
        </button>
        <button className="ln" onClick={() => sample(boxer, "boxer.webp")}>
          {t("Try a sprite sheet", "Probá con sprites")}
        </button>
        <button className="ln" onClick={() => sample(gym, "gym-things.webp")}>
          {t("Try loose things", "Probá con objetos sueltos")}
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
