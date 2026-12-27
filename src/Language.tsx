import { useSyncExternalStore } from "react";

type Locale = "en" | "es";
const base = import.meta.env.BASE_URL;
const key = "site.language";
function current(): Locale {
  return location.pathname === base + "es/" ? "es" : "en";
}

function syncHead() {
  const lang = current();
  document.documentElement.lang = lang;
  for (const element of document.head.querySelectorAll<HTMLElement>("[data-en][data-es]")) {
    const value = element.dataset[lang]!;
    if (element instanceof HTMLTitleElement) element.text = value;
    else element.setAttribute(element instanceof HTMLLinkElement ? "href" : "content", value);
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}
window.addEventListener("popstate", syncHead);
if (document.documentElement.lang !== current()) syncHead();

const english = (en: string, _es: string) => en;
const spanish = (_en: string, es: string) => es;

export function useText() {
  return useSyncExternalStore(subscribe, current) === "es" ? spanish : english;
}

export function Language() {
  const t = useText();
  return (
    <nav className="site-language" aria-label={t("Language", "Idioma")}>
      {(["en", "es"] as const).map((lang) => (
        <a
          key={lang}
          lang={lang}
          hrefLang={lang}
          href={base + (lang === "es" ? "es/" : "") + location.search + location.hash}
          aria-label={lang === "es" ? "Español" : "English"}
          aria-current={lang === current() ? "page" : undefined}
          onClick={(event) => {
            if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
              return;
            event.preventDefault();
            try {
              localStorage.setItem(key, lang);
            } catch {
              /* Storage may be disabled. */
            }
            if (lang !== current()) {
              history.pushState(history.state, "", event.currentTarget.href);
              window.dispatchEvent(new PopStateEvent("popstate"));
            }
          }}
        >
          {lang.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}

// Worker messages stay independent of the language selected while a cut is in progress.
const notices: Record<string, string> = {
  "That is not a picture this can read. Use PNG, JPG or WebP":
    "No se pudo leer la imagen. Usá PNG, JPG o WebP",
  "That picture is over 10 MB": "La imagen supera los 10 MB",
  "Could not save. Try again.": "No se pudo guardar. Volvé a probar.",
  "Could not open the example. Try again or choose a picture.":
    "No se pudo abrir el ejemplo. Volvé a probar o elegí una imagen.",
  "There is already a cut here": "Ya hay un corte acá",
  "These pieces do not line up, so they cannot be joined":
    "Las piezas no están alineadas. No se pueden unir",
  "That pixel is transparent. Pick a solid color.":
    "Ese píxel es transparente. Elegí un color sólido.",
  "There is no cut to join": "No hay ningún corte para unir",
  "Could not cut the picture.": "No se pudo cortar la imagen.",
  "This strip is too large. Use separate files or reduce the longest side.":
    "La tira es demasiado grande. Guardá las piezas por separado o reducí el lado más largo.",
  "The image worker stopped responding.": "El proceso de imagen dejó de responder.",
  "The image worker was reset.": "Se reinició el proceso de imagen.",
  "Could not create the image canvas.": "No se pudo crear el lienzo.",
  "Error processing the image.": "No se pudo procesar la imagen.",
  "Remove the flat background first, then the shapes show":
    "Quitá el fondo liso para detectar las formas",
  "This needs a picture with a transparent background":
    "Necesitás una imagen con fondo transparente",
};
export function message(value: string, text: ReturnType<typeof useText>) {
  if (text === english) return value;
  return (
    notices[value] ??
    value
      .replace(
        /^The image is (.+?) MP\). The limit is .+$/,
        "La imagen mide $1 MP). El límite es 33,5 MP (8192 × 4096). Reducila primero.",
      )
      .replace(/^Found (\d+) rows of (\d+)/, "Se detectaron $1 filas de $2")
      .replace(/\. (\d+) empty, left out$/, ". Se excluyeron $1 piezas vacías")
      .replace(/^Found 1 loose thing$/, "Se detectó un objeto suelto")
      .replace(/^Found (\d+) loose things$/, "Se detectaron $1 objetos sueltos")
      .replace(
        /^No grid found\. Starting with (\d+) by (\d+)$/,
        "No se detectó una grilla. Empezá con $1 por $2",
      )
      .replace(/^Cut at (\d+) px\. (\d+) pieces$/, "Corte en $1 px. Ahora hay $2 piezas")
      .replace(/^Joined\. (\d+) pieces$/, "Unión lista. Quedan $1 piezas")
      .replace(/^Moved to (\d+) px$/, "Corte movido a $1 px")
      .replace(/ saved\. Each frame is /, " guardado. Cada cuadro mide ")
      .replace(/ saved with 1 picture$/, " guardado con una imagen")
      .replace(/ saved with (\d+) pictures$/, " guardado con $1 imágenes")
      .replace(/ saved$/, " guardado")
  );
}
