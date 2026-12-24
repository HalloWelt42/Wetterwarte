// Was jede Telefon-Kachel bekommt: ihre Lage im Raster (w, h wählen die Form), ihre Einstellungen,
// die Daten des Orts und die Zeitzone des Orts.
import type { TelefonKachel } from "../kern/gemeinsam";
import type { Kompakt } from "../kern/kompakt";

export interface KachelProps {
  kachel: TelefonKachel;
  daten: Kompakt;
  zone: string;
}

/** Form einer Kachel als "WxH", etwa "2x1". */
export function form(k: TelefonKachel): string {
  return `${k.w}x${k.h}`;
}

const FELD = 122;
const FUGE = 6;

/** Breite und Höhe einer Kachel in Einheiten der Zeichnungen (Feld 122, Fuge 6). */
export function masse(k: TelefonKachel): [breite: number, hoehe: number] {
  return [k.w * (FELD + FUGE) - FUGE, k.h * (FELD + FUGE) - FUGE];
}
