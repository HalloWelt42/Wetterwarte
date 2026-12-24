// Werkzeug für Zeichnungen aus Werten: Jede Zeichnung ist ein SVG-Text mit fester Einheit (Feld 122, Fuge 6, wie das
// Raster am Telefon). Größer heißt, die ganze Zeichnung wird größer. Schrift folgt zusätzlich der Schriftstufe
// (--stufe, höchstens 1): Jede Stelle ist für die größte Stufe gebaut, kleiner passt es immer.
import { TEXT, wertfarbe, type Farbreihe, type Modus } from "./farben";

/** S, M und L tragen ihre Werte selbst (1x1, 2x1, 2x2 Felder); "bild" ist nur das Bild, die Werte stehen daneben. */
export type Form = "S" | "M" | "L" | "bild";

/** Breite und Höhe je Form. */
export const MASSE: Record<Form, [number, number]> = { bild: [122, 122], S: [122, 122], M: [250, 122], L: [250, 250] };

export const ZEICHENBREITE = 0.56; // mittlere Zeichenbreite von Barlow in Schriftgrößen, vorsichtig gerechnet

let nummer = 0;
/** Eindeutiger Name für Verläufe und Beschnitte; mehrere Zeichnungen stehen auf einer Seite. */
export const kennung = (): string => `z${++nummer}`;

export const klemme = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Weicher Übergang von 0 bei a nach 1 bei b. */
export function glatt(x: number, a: number, b: number): number {
  const t = klemme((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Zahl für SVG, kurz gerundet. */
export const z = (x: number, stellen = 1): string => (Math.round(x * 10 ** stellen) / 10 ** stellen).toString();

/** Zufall mit festem Anfang: gleiche Werte ergeben immer dasselbe Bild. */
export function zufall(saat: number): () => number {
  let s = saat * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

/** Punkt auf einem Kreis, 0 Grad ist oben, im Uhrzeigersinn. */
export function kreisPunkt(cx: number, cy: number, r: number, grad: number): [number, number] {
  const w = (grad * Math.PI) / 180;
  return [cx + Math.sin(w) * r, cy - Math.cos(w) * r];
}

export interface Schrift {
  farbe?: string;
  dicke?: number;
  anker?: "middle" | "end";
  klasse?: string;
  /** Platz in Einheiten der Zeichnung; die Schrift wird nie breiter. */
  platz?: number;
  /** Große Zahlen tragen das Bild und folgen der Schriftstufe nur halb. */
  fest?: boolean;
}

/** Darunter schrumpft Schrift mit der Stufe nicht weiter. */
const SCHRIFT_MIN = 11;

const schriftgroesse = (g: number, zeichen: number, s: Schrift): string => {
  const voll = Math.min(g, s.platz ? s.platz / (zeichen * ZEICHENBREITE) : g);
  if (s.fest) return `calc(${z(voll)}px * (1 + var(--stufe, 1)) / 2)`;
  return `max(${z(Math.min(voll, SCHRIFT_MIN))}px, ${z(voll)}px * var(--stufe, 1))`;
};

/** Fremder Text (Warnungen, Ortsnamen) darf nie als Auszeichnung in die Seite gelangen. */
export const sicher = (t: string): string => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function text(x: number, y: number, inhalt: string | number, g: number, s: Schrift = {}): string {
  const t = String(inhalt);
  if (!t) return "";
  return `<text x="${z(x)}" y="${z(y)}"${s.anker ? ` text-anchor="${s.anker}"` : ""}${s.klasse ? ` class="${s.klasse}"` : ""} style="font-size:${schriftgroesse(g, t.length, s)};font-weight:${s.dicke ?? 500};fill:${s.farbe ?? TEXT}">${sicher(t)}</text>`;
}

/** Zwei verschieden gesetzte Stücke in einer Zeile, etwa "Böen" und der Wert. */
export function zeile(x: number, y: number, stuecke: [inhalt: string | number, g: number, s: Schrift][], anker?: "middle" | "end"): string {
  const teile = stuecke.map(([inhalt, g, s], i) => `<tspan${i ? ' dx="4"' : ""} style="font-size:${schriftgroesse(g, String(inhalt).length, s)};font-weight:${s.dicke ?? 500};fill:${s.farbe ?? TEXT}">${sicher(String(inhalt))}</tspan>`);
  return `<text x="${z(x)}" y="${z(y)}"${anker ? ` text-anchor="${anker}"` : ""}>${teile.join("")}</text>`;
}

/** Senkrechter Farbverlauf. */
export function verlauf(id: string, oben: string, unten: string): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/></linearGradient>`;
}

/** Senkrechter Verlauf, dessen Farbe am Wert hängt: y0 gehört zu v0, y1 zu v1. */
export function wertverlauf(id: string, reihe: Farbreihe, v0: number, y0: number, v1: number, y1: number, modus: Modus): string {
  const n = 12;
  const stufen = Array.from({ length: n + 1 }, (_, i) => `<stop offset="${z(i / n, 3)}" stop-color="${wertfarbe(reihe, v0 + ((v1 - v0) * i) / n, modus)}"/>`);
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${z(y0)}" y2="${z(y1)}">${stufen.join("")}</linearGradient>`;
}

/** Weiche Linie durch Punkte, ohne über die Werte hinauszuschwingen (monotone kubische Kurve). */
export function kurve(punkte: [number, number][]): string {
  const n = punkte.length;
  const steigung = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (punkte[i + 1][1] - punkte[i][1]) / (punkte[i + 1][0] - punkte[i][0] || 1));
  // An Gipfeln und Tälern waagerecht, sonst das harmonische Mittel der Nachbarn: das bleibt immer flach genug
  const tangente = punkte.map((_, i) => {
    const [vor, nach] = [steigung[i - 1], steigung[i]];
    if (vor === undefined || nach === undefined) return vor ?? nach ?? 0;
    return vor * nach <= 0 ? 0 : (2 * vor * nach) / (vor + nach);
  });
  let d = `M${z(punkte[0][0])},${z(punkte[0][1])}`;
  for (let i = 1; i < n; i++) {
    const [[x0, y0], [x1, y1]] = [punkte[i - 1], punkte[i]];
    const drittel = (x1 - x0) / 3;
    d += ` C${z(x0 + drittel)},${z(y0 + tangente[i - 1] * drittel)} ${z(x1 - drittel)},${z(y1 - tangente[i] * drittel)} ${z(x1)},${z(y1)}`;
  }
  return d;
}

const KNAPP = 1.08; // so viel darf eine Zeile zu lang sein: etwas kleinere Schrift ist besser als ein Umbruch

/** Teilt Text auf höchstens so viele Zeilen auf, wie Platz ist; was nicht mehr passt, wird zu "...". */
export function umbruch(inhalt: string, platz: number, g: number, zeilen: number): string[] {
  const hoechstens = Math.max(4, Math.floor((platz * KNAPP) / (g * ZEICHENBREITE)));
  const aus: string[] = [];
  let offen = inhalt.trim().split(/ +/).join(" ");
  while (offen && aus.length < zeilen) {
    if (offen.length <= hoechstens) return [...aus, offen];
    const letzte = aus.length === zeilen - 1;
    const grenze = letzte ? hoechstens - 3 : hoechstens;
    const luecke = offen.lastIndexOf(" ", grenze);
    const schnitt = luecke > 3 ? luecke : grenze;
    aus.push(offen.slice(0, schnitt).trimEnd() + (letzte ? "..." : ""));
    offen = offen.slice(schnitt).trimStart();
  }
  return aus;
}

/** Fläche einer Schrift (x, y, Breite, Höhe) samt etwas Rand; dort zeichnet das Bild dahinter nichts Kleinteiliges. */
export type Freifeld = [x: number, y: number, b: number, h: number];

export function freifeld(x: number, y: number, inhalt: string, g: number, anker?: "middle" | "end", platz = Infinity): Freifeld {
  const b = Math.min(platz, inhalt.length * g * ZEICHENBREITE);
  const links = anker === "end" ? x - b : anker === "middle" ? x - b / 2 : x;
  return [links - 4, y - g * 0.8 - 3, b + 8, g + 6];
}

export const liegtIn = (x: number, y: number, felder: Freifeld[]): boolean => felder.some(([fx, fy, b, h]) => x > fx && x < fx + b && y > fy && y < fy + h);

/** Mehrere Zeilen untereinander, die letzte steht auf y. */
export const absatz = (x: number, y: number, zeilen: string[], g: number, s: Schrift = {}): string =>
  zeilen.map((t, i) => text(x, y - (zeilen.length - 1 - i) * (g + 2.5), t, g, s)).join("");

/** Fertige Zeichnung mit Beschnitt; name liest die Sprachausgabe vor. */
export function zeichnung(breite: number, hoehe: number, inhalt: string, name: string): string {
  const id = kennung();
  return `<svg class="zeichnung" viewBox="0 0 ${breite} ${hoehe}" role="img" aria-label="${sicher(name)}"><defs><clipPath id="${id}"><rect width="${breite}" height="${hoehe}" rx="8"/></clipPath></defs><g clip-path="url(#${id})">${inhalt}</g></svg>`;
}
