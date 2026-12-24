// Zahlen und Begriffe für die Telefonansicht: deutsches Komma, kurze Texte.
export { beaufort, richtung, richtungLang, windWort } from "../kern/wind";
export { pollenWort, pollenWortKurz, uvWort } from "../kern/worte";

export function zahl(v: number, stellen = 0): string {
  return v.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, useGrouping: false });
}

export function grad(v: number): string {
  return `${Math.round(v)}°`;
}

/** Anzahl Stufenpunkte (0 bis 3) zu einer DWD-Pollenstufe. */
export function pollenPunkte(stufe: number): number {
  return stufe < 0.5 ? 0 : Math.min(3, Math.ceil(stufe));
}

/** Luftgüte: CSS-Variable passend zur Stufe des europäischen Index. */
export function luftVar(index: number): string {
  if (index <= 40) return "--gut";
  if (index <= 60) return "--w1";
  if (index <= 80) return "--w2";
  if (index <= 100) return "--w3";
  return "--w4";
}

export function dauer(sekunden: number): string {
  const min = Math.round(sekunden / 60);
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}
