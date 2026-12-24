// Einordnung von Messwerten in kurze Worte für die Detailblätter (nur Deutung echter Werte,
// nie Ersatzwerte). Grenzen nach den üblichen Faustregeln.
import { beaufort, zahl } from "../format";
export { bewoelkungWort, feuchteWort, sichtWort, taupunktWort } from "../../kern/worte";

/** Warum sich die Temperatur anders anfühlt. */
export function gefuehltSatz(temp: number, gefuehlt: number, wind: number): string {
  const d = gefuehlt - temp;
  if (d <= -1) return wind >= 10 ? "Wind kühlt" : "fühlt sich kühler an";
  if (d >= 1) return "Feuchte macht es wärmer";
  return "wie gemessen";
}

/** Regenstärke zu mm je Stunde. */
export function regenStaerke(mmH: number): string {
  if (mmH < 0.5) return "sehr leichter Regen";
  if (mmH < 2.5) return "leichter Regen";
  if (mmH < 10) return "mäßiger Regen";
  if (mmH < 50) return "starker Regen";
  return "sehr starker Regen";
}

/** Was man bei einer Beaufort-Stufe draußen sieht. */
const BEAUFORT_ZEICHEN = [
  "Rauch steigt senkrecht auf",
  "Rauch zeigt den Wind, Fahnen hängen still",
  "Wind im Gesicht spürbar, Blätter säuseln",
  "Blätter und dünne Zweige bewegen sich",
  "Zweige bewegen sich, loses Papier fliegt",
  "Kleine Bäume schwanken",
  "Starke Äste bewegen sich, Schirme schwer zu halten",
  "Ganze Bäume bewegen sich, Gehen wird mühsam",
  "Zweige brechen ab, Gehen erheblich erschwert",
  "Äste brechen, Dachziegel können herabfallen",
  "Bäume werden entwurzelt, Schäden an Häusern",
  "Schwere Sturmschäden",
  "Verwüstungen",
];

export function beaufortZeichen(kmh: number): string {
  return BEAUFORT_ZEICHEN[beaufort(kmh)];
}

/** UV-Index mit einer Nachkommastelle, 0 ohne. */
export function uvZahl(uv: number): string {
  return zahl(uv, uv > 0 && uv < 10 ? 1 : 0);
}

/** Rat zum UV-Index. */
export function uvRat(uv: number): string {
  if (uv < 3) return "Kein Schutz nötig.";
  if (uv < 6) return "Mittags Schatten suchen, Sonnencreme.";
  if (uv < 8) return "Hut, Sonnenbrille und Sonnencreme.";
  if (uv < 11) return "Mittags möglichst drinnen bleiben.";
  return "Sonne meiden.";
}
