import { useText } from "@/Language";
import { cleanName, createStripFileName, createZipFileName } from "@/lib/download";
type Props = {
  source: string;
  prefix: string;
  strip: boolean;
  setStrip: (strip: boolean) => void;
  rename: (prefix: string) => void;
  count: number;
  save: () => void;
  disabled: boolean;
  saving: boolean;
};
export function SaveBar({
  source,
  prefix,
  strip,
  setStrip,
  rename,
  count,
  save,
  disabled,
  saving,
}: Props) {
  const t = useText();
  const fileName = strip ? createStripFileName(source) : createZipFileName(source);
  return (
    <footer>
      <label className="nf">
        <span>{t("Names start with", "Prefijo")}</span>
        <input
          key={prefix}
          defaultValue={prefix}
          spellCheck={false}
          disabled={strip}
          onBlur={(e) => {
            const next = cleanName(e.target.value) || "slice";
            e.target.value = next;
            if (next !== prefix) rename(next);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
      <div className="save-actions">
        <div className="al" role="group" aria-label={t("Save as", "Guardar como")}>
          <button aria-pressed={!strip} onClick={() => strip && setStrip(false)}>
            {t("Separate files", "Por separado")}
          </button>
          <button aria-pressed={strip} onClick={() => !strip && setStrip(true)}>
            {t("One strip", "Una tira")}
          </button>
        </div>
        <button
          className="go"
          disabled={disabled || !count}
          onClick={save}
          title={fileName + " (Ctrl E)"}
        >
          {saving ? t("Saving…", "Guardando…") : t(`Save ${count}`, `Guardar ${count}`)}
          <small>{fileName}</small>
        </button>
      </div>
    </footer>
  );
}
