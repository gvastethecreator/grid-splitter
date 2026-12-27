import { useText, message } from "@/Language";
import { useCallback, useEffect, useRef, useState } from "react";
import { Brand, CutBar } from "@/components/CutBar";
import { EmptyState } from "@/components/EmptyState";
import { CuttingMat } from "@/components/CuttingMat";
import { Tray } from "@/components/Tray";
import { PieceOptions } from "@/components/PieceOptions";
import { PieceViewer } from "@/components/PieceViewer";
import { SaveBar } from "@/components/SaveBar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useCutter } from "@/hooks/useCutter";
import { useImageIntake } from "@/hooks/useImageIntake";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useToasts } from "@/hooks/useToasts";
import { validateImageBudget, MAX_IMAGE_FILE_SIZE } from "@/lib/files";
import { extractDominantColors } from "@/lib/palette";
import {
  createStripFileName,
  createZipFileName,
  downloadStrip,
  downloadZip,
  zipSlices,
} from "@/lib/download";

type Source = { file: File; image: HTMLImageElement; colors: string[]; id: number };
const unreadable = "That is not a picture this can read. Use PNG, JPG or WebP";

export default function App() {
  const t = useText();
  const [source, setSource] = useState<Source>();
  const [error, setError] = useState("");
  const sequence = useRef(0);
  const open = useCallback(async (file: File) => {
    const id = ++sequence.current;
    setError("");
    const fail = (text: string) => {
      if (id === sequence.current) setError(text);
    };
    try {
      const valid = await validateImageBudget(file);
      if (id !== sequence.current) return;
      if (!valid.valid) {
        fail(
          file.size > MAX_IMAGE_FILE_SIZE
            ? "That picture is over 10 MB"
            : valid.reason?.includes("MP")
              ? valid.reason
              : unreadable,
        );
        return;
      }
      const image = new Image();
      image.onerror = () => {
        URL.revokeObjectURL(image.src);
        fail(unreadable);
      };
      image.onload = () => {
        if (id !== sequence.current) {
          URL.revokeObjectURL(image.src);
          return;
        }
        setSource({ file, image, id, colors: extractDominantColors(image) });
      };
      image.src = URL.createObjectURL(file);
    } catch {
      fail(unreadable);
    }
  }, []);
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.image.src);
    },
    [source],
  );
  const { isDragging } = useImageIntake(open);
  function close() {
    sequence.current++;
    setSource(undefined);
    setError("");
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".em .go")?.focus());
  }
  return source ? (
    <Workbench
      key={source.id}
      source={source}
      dragging={isDragging}
      error={message(error, t)}
      clearError={() => setError("")}
      close={close}
    />
  ) : (
    <div id="app" className="empty">
      <header>
        <Brand />
        <div className="fi dim">
          {t("Your picture stays on this device", "La imagen queda en tu dispositivo")}
        </div>
      </header>
      <EmptyState
        onFile={open}
        error={message(error, t)}
        onError={setError}
        dragging={isDragging}
      />
    </div>
  );
}

function Workbench({
  source,
  dragging,
  error,
  clearError,
  close,
}: {
  source: Source;
  dragging: boolean;
  error: string;
  clearError: () => void;
  close: () => void;
}) {
  const t = useText();
  const { file, image, colors } = source;
  const { addToast, toasts } = useToasts();
  const notify = useCallback((text: string) => addToast("success", text), [addToast]);
  const c = useCutter(file, notify);
  const { now, options: o, edit, keep, pieces, result, update, setPiece, find, pending } = c;
  const [id, setId] = useState<number>();
  const [one, setOne] = useState(false);
  const [pick, setPick] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const selected =
    pieces.find((p) => p.id === id && (!p.rect.speck || p.keep)) ?? keep[0] ?? pieces[0];
  const select = (value: number) => {
    setId(value);
    setPlaying(false);
  };
  const play = () => {
    if (!keep.length) return;
    if (!playing && window.innerWidth <= 860)
      document.querySelector(".vw")?.scrollIntoView({ block: "center" });
    setPlaying((p) => !p);
  };
  useEffect(() => {
    if (!keep.length) setPlaying(false);
  }, [keep.length]);
  const flat = result?.flat && !o.bgRemoveEnabled && !now.dismissed ? result.flat : undefined;
  async function save() {
    if (!keep.length || pending || saving) return;
    setSaving(true);
    try {
      if (now.strip) {
        const name = createStripFileName(file.name);
        const { w, h } = await downloadStrip(keep, name, now.align);
        notify(`${name} saved. Each frame is ${w} × ${h}`);
      } else {
        const name = createZipFileName(file.name);
        downloadZip(await zipSlices(keep), name);
        notify(`${name} saved with ${keep.length} ${keep.length === 1 ? "picture" : "pictures"}`);
      }
    } catch (e) {
      addToast("error", e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  }
  useKeyboardShortcuts({
    onEscape: () => {
      if (pick) setPick(false);
      else if (playing) setPlaying(false);
      else close();
    },
    onExport: save,
    play,
    undo: c.undo,
    redo: c.redo,
  });
  return (
    <div id="app">
      <a className="skip" href="#mat">
        {t("Skip to preview", "Ir a la vista previa")}
      </a>
      <span className="sr">{file.name}</span>
      <CutBar cutter={c} image={image} one={one} scope={setOne} close={close} />
      <CuttingMat
        cutter={c}
        image={image}
        selected={selected?.id}
        select={select}
        one={one}
        dragging={dragging}
        pick={pick}
        picked={(color) => {
          update({ bgRemoveColor: color, bgRemoveEnabled: true });
          setPick(false);
        }}
        notify={notify}
      >
        {error ? (
          <div className="nt" role="alert">
            {error}
            <button className="ln" onClick={clearError}>
              {t("Dismiss", "Cerrar")}
            </button>
          </div>
        ) : c.error ? (
          <div className="nt" role="alert">
            {message(c.error, t)}
            <button className="ln" onClick={c.retry}>
              {t("Try again", "Reintentá")}
            </button>
            {c.canUndo && (
              <button className="ln" onClick={c.undo}>
                {t("Go back", "Volvé atrás")}
              </button>
            )}
          </div>
        ) : pick ? (
          <div className="nt">
            {t("Press the color to remove", "Tocá el color que querés quitar")}
            <button className="ln" onClick={() => setPick(false)}>
              {t("Cancel", "Cancelar")}
            </button>
          </div>
        ) : c.slow ? (
          <div className="nt" role="status">
            {t("Cutting", "Cortando")}
          </div>
        ) : flat ? (
          <div className="nt">
            <i style={{ background: flat }} />
            {t("The background is one flat color", "El fondo es de un solo color")}
            <button
              className="ln"
              onClick={() =>
                find("auto", {
                  bgRemoveEnabled: true,
                  bgRemoveColor: flat,
                  bgRemoveTolerance: 12,
                  bgRemoveSmoothness: 10,
                })
              }
            >
              {t("Remove it", "Quitalo")}
            </button>
            <button className="ln" onClick={() => edit({ dismissed: true })}>
              {t("Keep it", "Dejalo")}
            </button>
          </div>
        ) : result && !keep.length ? (
          <div className="nt" role="status">
            {t(
              "Nothing selected. Check a piece below to save it.",
              "No elegiste nada. Marcá una pieza abajo para guardarla.",
            )}
          </div>
        ) : (
          <ToastViewport toasts={toasts.slice(-1)} />
        )}
      </CuttingMat>
      <Tray
        pieces={pieces}
        selected={selected?.id}
        select={select}
        toggle={(p) => setPiece(p.id, { keep: !p.keep })}
        rename={(id, name) => edit({ names: { ...now.names, [id]: name } })}
        bring={() =>
          update({
            includeStrays: true,
            rects: o.rects?.map((r) => (r.speck ? { ...r, keep: true } : r)),
          })
        }
      />
      <aside aria-label={t("Every piece", "Todas las piezas")}>
        <PieceViewer
          selected={selected}
          pieces={keep}
          pixel={o.pixelSnappingEnabled}
          playing={playing && keep.length > 0}
          align={now.align}
          toggle={play}
          pending={pending}
          notify={notify}
        />
        <div className="options">
          <PieceOptions
            cutter={c}
            colors={colors}
            pick={() => {
              setPick(true);
              document.getElementById("mat")?.scrollIntoView({ block: "center" });
            }}
          />
        </div>
      </aside>
      <SaveBar
        source={file.name}
        prefix={now.prefix}
        strip={now.strip}
        setStrip={(strip) => edit({ strip })}
        rename={(prefix) => edit({ prefix })}
        count={keep.length}
        save={save}
        disabled={pending || saving}
        saving={saving}
      />
    </div>
  );
}
