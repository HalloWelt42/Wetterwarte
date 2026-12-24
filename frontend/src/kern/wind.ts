// Windbegriffe für alle Ansichten: Windstärke nach Beaufort, Worte und Himmelsrichtungen.

const RICHTUNGEN = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"];
const RICHTUNGEN_LANG = ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"];

/** Himmelsrichtung, aus der der Wind kommt (kurz). */
export function richtung(gradzahl: number): string {
  return RICHTUNGEN[Math.round(gradzahl / 45) % 8];
}

export function richtungLang(gradzahl: number): string {
  return RICHTUNGEN_LANG[Math.round(gradzahl / 45) % 8];
}

const BEAUFORT = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];
const BEAUFORT_TEXT = [
  "Windstill", "Leiser Zug", "Leichte Brise", "Schwache Brise", "Mäßige Brise", "Frische Brise",
  "Starker Wind", "Steifer Wind", "Stürmischer Wind", "Sturm", "Schwerer Sturm", "Orkanartiger Sturm", "Orkan",
];
const BEAUFORT_KURZ: Record<number, string> = { 8: "Stürmisch", 11: "Orkanartig" };

export function beaufort(kmh: number): number {
  const i = BEAUFORT.findIndex((g) => kmh < g);
  return i === -1 ? 12 : i;
}

export function windWort(kmh: number): string {
  return BEAUFORT_TEXT[beaufort(kmh)];
}

/** Wie windWort, für enge Flächen. */
export function windWortKurz(kmh: number): string {
  return BEAUFORT_KURZ[beaufort(kmh)] ?? windWort(kmh);
}
