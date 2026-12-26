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
  const fileName = strip ? createStripFileName(source) : createZipFileName(source);
  return (
    <footer>
      <label className="nf">
        <span>Names start with</span>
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
        <div className="al" role="group" aria-label="Save as">
          <button aria-pressed={!strip} onClick={() => strip && setStrip(false)}>
            Separate files
          </button>
          <button aria-pressed={strip} onClick={() => !strip && setStrip(true)}>
            One strip
          </button>
        </div>
        <button
          className="go"
          disabled={disabled || !count}
          onClick={save}
          title={fileName + " (Ctrl E)"}
        >
          {saving ? "Saving…" : `Save ${count}`}
          <small>{fileName}</small>
        </button>
      </div>
    </footer>
  );
}
