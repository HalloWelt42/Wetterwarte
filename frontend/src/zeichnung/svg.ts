// Werkzeug für Zeichnungen aus Werten: Jede Zeichnung ist ein SVG-Text mit fester Einheit (Feld 122, Fuge 6, wie das
// Raster am Telefon). Größer heißt, die ganze Zeichnung wird größer. Kleine Schrift wächst zusätzlich mit der
// Schriftstufe (--stufe), höchstens bis zu dem Platz, den die Stelle hat.
import { TEXT } from "./farben";

/** S, M und L tragen ihre Werte selbst (1x1, 2x1, 2x2 Felder); "bild" ist nur das Bild, die Werte stehen daneben. */
export type Form = "S" | "M" | "L" | "bild";

/** Breite und Höhe je Form. */
export const MASSE: Record<Form, [number, number]> = { bild: [122, 122], S: [122, 122], M: [250, 122], L: [250, 250] };

const ZEICHENBREITE = 0.56; // mittlere Zeichenbreite von Barlow in Schriftgrößen, vorsichtig gerechnet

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
  /** Große Zahlen füllen ihren Platz schon und wachsen nicht mit der Schriftstufe. */
  fest?: boolean;
}

const schriftgroesse = (g: number, zeichen: number, s: Schrift): string => {
  const hoechstens = s.platz ? s.platz / (zeichen * ZEICHENBREITE) : g * 1.25;
  return s.fest ? `${z(Math.min(g, s.platz ? hoechstens : g))}px` : `min(calc(${g}px * var(--stufe, 1)), ${z(hoechstens)}px)`;
};

export function text(x: number, y: number, inhalt: string | number, g: number, s: Schrift = {}): string {
  const t = String(inhalt);
  return `<text x="${z(x)}" y="${z(y)}"${s.anker ? ` text-anchor="${s.anker}"` : ""}${s.klasse ? ` class="${s.klasse}"` : ""} style="font-size:${schriftgroesse(g, t.length, s)};font-weight:${s.dicke ?? 500};fill:${s.farbe ?? TEXT}">${t}</text>`;
}

/** Zwei verschieden gesetzte Stücke in einer Zeile, etwa "Böen" und der Wert. */
export function zeile(x: number, y: number, stuecke: [inhalt: string | number, g: number, s: Schrift][], anker?: "middle" | "end"): string {
  const teile = stuecke.map(([inhalt, g, s], i) => `<tspan${i ? ' dx="4"' : ""} style="font-size:${schriftgroesse(g, String(inhalt).length, s)};font-weight:${s.dicke ?? 500};fill:${s.farbe ?? TEXT}">${inhalt}</tspan>`);
  return `<text x="${z(x)}" y="${z(y)}"${anker ? ` text-anchor="${anker}"` : ""}>${teile.join("")}</text>`;
}

/** Senkrechter Farbverlauf. */
export function verlauf(id: string, oben: string, unten: string): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/></linearGradient>`;
}

/** Fertige Zeichnung mit Beschnitt; name liest die Sprachausgabe vor. */
export function zeichnung(breite: number, hoehe: number, inhalt: string, name: string): string {
  const id = kennung();
  return `<svg class="zeichnung" viewBox="0 0 ${breite} ${hoehe}" role="img" aria-label="${name}"><defs><clipPath id="${id}"><rect width="${breite}" height="${hoehe}" rx="8"/></clipPath></defs><g clip-path="url(#${id})">${inhalt}</g></svg>`;
}
