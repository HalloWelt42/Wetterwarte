// Wiederkehrende Teile der Zeichnungen: Einpassen, Titel, Bogen, Wasser und Regenglas.
import { bildfarbe, FELD, TEXT, TEXT_2, wertfarbe, type Modus } from "./farben";
import { kennung, klemme, kreisPunkt, text, z, zeichnung } from "./svg";

/** Kantenlänge eines Felds; kleine Kacheln sind genau so groß. */
export const FELDMASS = 122;
const GROESSTER_MASSSTAB = 1.7;

/** Hohe und kleine Flächen bekommen das kleine Bild, alles andere das breite. */
export const istSchmal = (b: number, h: number): boolean => b < 230 && b < h * 1.6;

/**
 * Zeichnet in eigener Einheit und dehnt das Ergebnis auf die Fläche. `mindestens` passt immer hinein; was die Fläche
 * mehr hat, bekommt `inhalt` als zusätzliche Breite und Höhe. `weg` schneidet oben Platz für einen Titel ab, der fehlt.
 */
export function eingepasst(b: number, h: number, mindestens: [number, number], name: string, inhalt: (b: number, h: number) => string, weg = 0): string {
  const k = Math.min(b / mindestens[0], h / (mindestens[1] - weg), GROESSTER_MASSSTAB);
  return zeichnung(b, h, `<g transform="scale(${z(k, 3)}) translate(0 ${-weg})">${inhalt(b / k, h / k + weg)}</g>`, name);
}

/** Ein Feld (122 x 122) in der Mitte einer Fläche. */
export const mittig = (b: number, h: number, feld: string): string => `<g transform="translate(${z((b - FELDMASS) / 2)} ${z((h - FELDMASS) / 2)})">${feld}</g>`;

export const titel = (inhalt: string, platz: number, farbe = TEXT_2): string => text(10, 21, inhalt, 14, { dicke: 600, farbe, platz });

export const flaeche = (b: number, h: number, fuellung: string, rest = ""): string => `<rect width="${z(b)}" height="${z(h)}" fill="${fuellung}" ${rest}/>`;

/** Kreisbogen im Uhrzeigersinn, 0 Grad ist oben. */
export function bogen(cx: number, cy: number, r: number, von: number, bis: number): string {
  const [x1, y1] = kreisPunkt(cx, cy, r, von);
  const [x2, y2] = kreisPunkt(cx, cy, r, bis);
  return `M${z(x1)},${z(y1)} A${r},${r} 0 ${bis - von > 180 ? 1 : 0} 1 ${z(x2)},${z(y2)}`;
}

/** Wasserfläche mit laufender Welle ab y, tief genug für den Beschnitt darüber. */
export function welle(x: number, y: number, breite: number, tiefe: number, hub: number, farbe: string, dauer: number): string {
  let d = `M${z(x - breite)},${z(y)}`;
  for (let k = 0; k < 6; k++) d += ` q${z(breite / 4)},${z(k % 2 ? hub : -hub)} ${z(breite / 2)},0`;
  return `<path class="z-stroem" style="--weg:${z(breite)}px;--dauer:${dauer}s" d="${d} V${z(y + tiefe)} H${z(x - breite)} Z" fill="${farbe}"/>`;
}

export interface Glas {
  /** Füllung in mm und die Menge, bei der es voll ist. */
  mm: number;
  voll: number;
  /** Vergleichsmenge als gestrichelte Linie. */
  marke?: number;
}

/** Glas, das so voll steht, wie es geregnet hat. Mit Vergleichslinie zählt für die Farbe der Anteil daran. */
export function glas(x: number, y: number, breite: number, hoehe: number, g: Glas, modus: Modus): string {
  const id = kennung();
  const r = breite * 0.3;
  const stand = (mm: number) => y + hoehe - klemme(mm / g.voll, 0, 1) * (hoehe - 6);
  const staerke = g.marke ? (g.mm / g.marke) ** 2 * 1.2 : g.mm / 4;
  const wasser = g.mm > 0 ? welle(x, stand(g.mm), breite, hoehe + 10, Math.min(3, breite / 10), wertfarbe("regen", staerke, modus), 5) : "";
  const marke = g.marke === undefined ? "" : `<path d="M${z(x - 4)},${z(stand(g.marke))} h${z(breite + 8)}" stroke-width="2.4" stroke-dasharray="4 3" style="stroke:${TEXT}"/>`;
  return `<defs><clipPath id="${id}"><path d="M${z(x)},${y} V${z(y + hoehe - r)} q0,${z(r)} ${z(r)},${z(r)} h${z(breite - 2 * r)} q${z(r)},0 ${z(r)},${z(-r)} V${y} Z"/></clipPath></defs>`
    + `<g clip-path="url(#${id})"><rect x="${z(x)}" y="${y}" width="${z(breite)}" height="${z(hoehe)}" style="fill:${FELD}"/>${wasser}<rect x="${z(x + breite * 0.14)}" y="${y}" width="${z(breite * 0.12)}" height="${z(hoehe)}" fill="${bildfarbe("#ffffff", modus)}" opacity="${modus === "nacht" ? 0.05 : 0.16}"/></g>${marke}`;
}
