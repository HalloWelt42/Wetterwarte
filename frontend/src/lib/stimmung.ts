// Stimmung des Hintergrunds im Modus "Atmosphäre" (CSS-Klasse in app.css) und der Farbmodus, der dazu passt.
import type { Modus } from "../zeichnung/farben";
import { stil } from "./stil.svelte";
import { thema } from "./thema.svelte";
import { wetter } from "./wetter.svelte";

type Stimmung = "tag-klar" | "tag-wolkig" | "regen" | "nacht-klar";

const DUNKLES_GLAS: Stimmung[] = ["regen", "nacht-klar"];

/** Stimmung zum Wetter am gewählten Ort, null ohne Atmosphäre. */
export function stimmung(): Stimmung | null {
  if (!stil.atmo) return null;
  const icon = wetter.aktuell?.icon ?? "";
  if (icon.includes("night")) return "nacht-klar";
  if (/^(rain|drizzle|thunder)/.test(icon)) return "regen";
  if (/^(overcast|cloudy$|fog)/.test(icon)) return "tag-wolkig";
  return "tag-klar";
}

/** Farbmodus der Zeichnungen am Desktop: Bei Regen und nachts sind die Kacheln auch im hellen Thema dunkel. */
export function zeichenmodus(): Modus {
  const s = stimmung();
  return thema.wert === "dunkel" || (s !== null && DUNKLES_GLAS.includes(s)) ? "dunkel" : "hell";
}
