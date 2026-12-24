// Gemeinsame Zeitleiste von Regen und Wolken. Das Radar kommt alle 5 Minuten und reicht zwei Stunden voraus, der
// Satellit alle 10 Minuten und hängt bis zu einer halben Stunde nach. Je Schritt steht hier, welche Bilder zusammengehören.
import { FILM_STUNDEN, type Radarbild, type Wolkenbild } from "./bilder";

export interface Schritt {
  zeit: string;
  offset: number; // Minuten zu jetzt
  art: "gemessen" | "vorhersage";
  regen: string | null; // Kennung des Radarbilds
  wolken: string | null; // Kennung des Wolkenbilds
  wolkenZeit: string | null; // Aufnahmezeit, wenn sie vom Schritt abweicht
}

export interface Wahl {
  regen: boolean;
  wolken: boolean;
  rueckblickMin: number;
}

const MIN = 60_000;
const WOLKEN_SCHRITT_MIN = 10;
const SPIELRAUM_MIN = 2; // so viel später als der Schritt darf eine Aufnahme sein
const WOLKEN_ZU_ALT_MIN = 60; // danach gehört ein Wolkenbild nicht mehr zu einem gemessenen Schritt

const ms = (zeit: string): number => new Date(zeit).getTime();
const imRaster = (zeit: string): boolean => new Date(zeit).getUTCMinutes() % WOLKEN_SCHRITT_MIN === 0;

function nurRegen(radar: Radarbild[], rueckblickMin: number): Schritt[] {
  return radar.filter((r) => r.offset >= -rueckblickMin).map((r) => ({ zeit: r.zeit, offset: r.offset, art: r.art, regen: r.id, wolken: null, wolkenZeit: null }));
}

function nurWolken(wolken: Wolkenbild[], rueckblickMin: number): Schritt[] {
  const jetzt = ms(wolken.at(-1)?.zeit ?? "");
  return wolken
    .map((w): Schritt => ({ zeit: w.zeit, offset: Math.round((ms(w.zeit) - jetzt) / MIN), art: "gemessen", regen: null, wolken: w.id, wolkenZeit: null }))
    .filter((s) => s.offset >= -rueckblickMin);
}

/** Neuestes Wolkenbild, das es zur Zeit eines Schritts schon gab. */
function wolkeZu(s: Schritt, wolken: Wolkenbild[]): Wolkenbild | undefined {
  const w = wolken.findLast((k) => ms(k.zeit) <= ms(s.zeit) + SPIELRAUM_MIN * MIN);
  return w && s.art === "gemessen" && ms(s.zeit) - ms(w.zeit) > WOLKEN_ZU_ALT_MIN * MIN ? undefined : w;
}

/** Schritte der Zeitleiste, älteste zuerst. Fehlt eine der beiden Quellen, läuft sie mit der anderen. */
export function zeitleiste(radar: Radarbild[], wolken: Wolkenbild[], wahl: Wahl): Schritt[] {
  const mitRegen = wahl.regen && radar.length > 0;
  const mitWolken = wahl.wolken && wolken.length > 0;
  if (!mitWolken) return mitRegen ? nurRegen(radar, wahl.rueckblickMin) : [];
  if (!mitRegen) return nurWolken(wolken, wahl.rueckblickMin);
  return nurRegen(radar, wahl.rueckblickMin)
    .filter((s) => s.offset === 0 || imRaster(s.zeit))
    .map((s) => {
      const w = wolkeZu(s, wolken);
      return { ...s, wolken: w?.id ?? null, wolkenZeit: w && ms(w.zeit) !== ms(s.zeit) ? w.zeit : null };
    });
}

/** Stelle von "jetzt": der letzte gemessene Schritt. */
export const jetztStelle = (schritte: Schritt[]): number => Math.max(0, schritte.findLastIndex((s) => s.art === "gemessen"));

/** Wählbare Rückblicke in Stunden: ohne Archiv nur der Film, sonst bis zu dessen ganzer Länge. */
export const rueckblickStufen = (archivStunden: number): number[] => [
  FILM_STUNDEN,
  ...[12, 24].filter((h) => h <= archivStunden),
  ...(archivStunden > 24 ? [archivStunden] : []),
];
