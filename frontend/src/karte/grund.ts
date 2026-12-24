// Kartengrund der Wolkenkachel als SVG: Land und Meer unter den Bildern, Grenzen, Städte und Ort darüber. Dieselbe
// Mercator-Rechnung wie der Bildausschnitt aus dem Backend (providers/wolken.py), der Ort steht genau in der Mitte.
import type { Position } from "geojson";
import { KARTE_DUNKEL, LINIEN, ORT } from "./farben";
import type { Europa, Stadt } from "./geo";
import { weltPixel } from "./mercator";

export interface Ausschnitt {
  lon: number;
  lat: number;
  zoom: number;
  b: number;
  h: number;
}

const METER_JE_PUNKT = 156_543; // Weltbreite in Mercator-Metern durch 256 Punkte
const RAND = 30; // Punkte um den Ausschnitt, damit Striche am Rand nicht enden
const SCHRIFT = 14;
const ZEICHEN = 8; // Breite je Zeichen, zum Platzhalten
const KOPF = 40; // Platz für das Etikett oben links

/** So viel Land zeigt eine Kachel: klein etwa ein halbes Deutschland rundum, groß Mitteleuropa. */
export function zoomFuer(b: number): number {
  const kilometer = b < 200 ? 825 : b < 300 ? 1100 : 1350;
  return Math.round(Math.log2((METER_JE_PUNKT * b) / (kilometer * 1000)) * 100) / 100;
}

type Punkt = [number, number];

function projektion(a: Ausschnitt): (p: Position) => Punkt {
  const mitte = weltPixel(a.lon, a.lat, a.zoom);
  return ([lon, lat]) => {
    const w = weltPixel(lon, lat, a.zoom);
    return [w.x - mitte.x + a.b / 2, w.y - mitte.y + a.h / 2];
  };
}

function pfad(linien: Position[][], a: Ausschnitt, zu: boolean): string {
  const lage = projektion(a);
  let d = "";
  for (const linie of linien) {
    const p = linie.map(lage);
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    if (Math.max(...xs) < -RAND || Math.min(...xs) > a.b + RAND || Math.max(...ys) < -RAND || Math.min(...ys) > a.h + RAND) continue;
    d += `M${p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L")}${zu ? "Z" : ""}`;
  }
  return d;
}

/** Städte, deren Name ganz im Bild steht und weder Etikett noch Ort noch einen wichtigeren Namen verdeckt. */
export function sichtbareStaedte(staedte: Stadt[], a: Ausschnitt): { name: string; x: number; y: number }[] {
  const lage = projektion(a);
  const rang = a.b < 200 ? 1 : 2;
  const belegt: number[][] = [[0, 0, a.b < 200 ? 60 : 120, KOPF], [a.b / 2 - 14, a.h / 2 - 14, a.b / 2 + 14, a.h / 2 + 14]];
  const aus: { name: string; x: number; y: number }[] = [];
  for (const s of staedte.filter((q) => q.rang <= rang)) {
    const [x, y] = lage([s.lon, s.lat]);
    const k = [x - 4, y - 9, x + 8 + s.name.length * ZEICHEN, y + 9];
    const drin = k[0] > 2 && k[1] > 2 && k[2] < a.b - 2 && k[3] < a.h - 14;
    if (!drin || belegt.some((o) => k[0] < o[2] && k[2] > o[0] && k[1] < o[3] && k[3] > o[1])) continue;
    belegt.push(k);
    aus.push({ name: s.name, x, y });
  }
  return aus;
}

const huelle = (a: Ausschnitt, inhalt: string): string => `<svg viewBox="0 0 ${a.b} ${a.h}" width="${a.b}" height="${a.h}" aria-hidden="true">${inhalt}</svg>`;

/** Unter den Wolken: Meer und Land */
export function zeichneGrund(e: Europa, a: Ausschnitt): string {
  return huelle(a, `<rect width="${a.b}" height="${a.h}" fill="${KARTE_DUNKEL.meer}"/><path d="${pfad(e.land, a, true)}" fill="${KARTE_DUNKEL.land}"/>`);
}

/** Über den Wolken: Grenzen, Städte, Ort */
export function zeichneDarueber(e: Europa, a: Ausschnitt): string {
  const { linie } = KARTE_DUNKEL;
  const striche = (Object.keys(LINIEN) as (keyof typeof LINIEN)[]).map((art) => `<path d="${pfad(e[art], a, false)}" stroke-width="${LINIEN[art][0]}" opacity="${LINIEN[art][1]}"/>`).join("");
  const namen = sichtbareStaedte(e.staedte, a)
    .map(({ name, x, y }) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" stroke-width="1.4"/><text x="${(x + 5).toFixed(1)}" y="${(y + 5).toFixed(1)}" stroke-width="3.4">${name}</text>`)
    .join("");
  return huelle(
    a,
    `<g fill="none" stroke="${linie}" stroke-linejoin="round">${striche}</g>` +
      `<g fill="#fff" stroke="${linie}" stroke-linejoin="round" paint-order="stroke" font-size="${SCHRIFT}" font-weight="600">${namen}</g>` +
      `<circle cx="${a.b / 2}" cy="${a.h / 2}" r="${a.b < 200 ? 6 : 7}" fill="${ORT}" stroke="#fff" stroke-width="2.5"/>`,
  );
}
