// Wettersymbole als Zeichnung, je Art eines, am Tag mit Sonne und nachts mit Mond. Feld 48x48.
import type { Wetterart } from "../kern/gemeinsam";
import { bildfarbe, type Modus } from "./farben";
import { wolke } from "./himmel";
import { kennung, kreisPunkt, verlauf, z } from "./svg";

const FELD = 48;

/** Inhalt eines Symbols im Feld 48x48. */
function form(art: Wetterart, tag: boolean, modus: Modus): string {
  const hell = modus === "hell";
  const f = (hex: string) => bildfarbe(hex, modus);
  const weiss = (x: number, y: number, b: number) => wolke(x, y, b, hell ? "#b9c8d7" : "#f4f8fc", hell ? "#7d92a8" : "#a3b4c6", 0, modus);
  const grau = (x: number, y: number, b: number, art = 0) => wolke(x, y, b, hell ? "#8fa2b5" : "#c2cedb", hell ? "#566a7f" : "#6f8296", art, modus);

  const sonne = (cx: number, cy: number, r: number) => {
    const id = kennung();
    const strahlen = Array.from({ length: 8 }, (_, i) => {
      const [ax, ay] = kreisPunkt(cx, cy, r + 4, i * 45);
      const [ex, ey] = kreisPunkt(cx, cy, r + 8, i * 45);
      return `<path d="M${z(ax)},${z(ay)} L${z(ex)},${z(ey)}"/>`;
    });
    return `<defs>${verlauf(id, f("#ffd84a"), f("#ff9a1f"))}</defs><g class="z-strahlen" style="transform-origin:${cx}px ${cy}px" stroke="${f("#ffb52e")}" stroke-width="3" stroke-linecap="round">${strahlen.join("")}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`;
  };
  const mond = (cx: number, cy: number, r: number) =>
    `<path d="M${z(cx + r * 0.35)},${z(cy - r)} A${r},${r} 0 1 0 ${z(cx + r)},${z(cy + r * 0.35)} A${z(r * 0.8)},${z(r * 0.8)} 0 0 1 ${z(cx + r * 0.35)},${z(cy - r)} Z" fill="${f(hell ? "#7f8fd0" : "#ffe9a8")}"/>`;
  const licht = (cx: number, cy: number, r: number) => (tag ? sonne(cx, cy, r) : mond(cx, cy, r + 3));

  const tropfen = (anzahl: number, laenge: number, dicke: number, y = 36) => {
    const striche = Array.from({ length: anzahl }, (_, i) =>
      `<path style="--versatz:${z((i * 0.37) % 1, 2)}s" d="M${z(14 + (i * 22) / Math.max(1, anzahl - 1))},${y} l${z(-laenge * 0.28)},${laenge}"/>`);
    return `<g class="z-tropf" stroke="${f(hell ? "#1f78e6" : "#5fb4ff")}" stroke-width="${dicke}" stroke-linecap="round">${striche.join("")}</g>`;
  };
  const kugeln = (farbe: string, liste: [number, number, number][]) =>
    `<g class="z-tropf z-langsam" fill="${f(farbe)}">${liste.map(([x, y, r], i) => `<circle style="--versatz:${z(i * 0.4)}s" cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
  const blitz = (d: string) => `<path class="z-blitz" d="${d}" fill="${f("#ffc21f")}"/>`;

  switch (art) {
    case "klar": return tag ? sonne(24, 24, 11) : mond(23, 24, 15);
    case "heiter": return licht(18, 18, 9) + weiss(17, 22, 28);
    case "wolkig": return licht(31, 15, 8) + weiss(3, 16, 37);
    case "bedeckt": return grau(17, 6, 29, 1) + weiss(2, 16, 40);
    case "nebel": return weiss(7, 4, 34) + `<g stroke="${f(hell ? "#7d92a8" : "#a3b4c6")}" stroke-width="3.2" stroke-linecap="round"><path d="M7,31 H36"/><path d="M13,37.5 H42"/><path d="M8,44 H33"/></g>`;
    case "niesel": return weiss(5, 8, 38) + tropfen(3, 4, 2.6);
    case "regen": return grau(5, 7, 38) + tropfen(4, 8, 3);
    case "schauer": return licht(33, 13, 7) + weiss(3, 11, 36) + tropfen(3, 7, 3);
    case "schnee": return weiss(5, 7, 38) + kugeln(hell ? "#6aa9e8" : "#e8f4ff", [[14, 37, 2.6], [24, 41, 2.6], [34, 37, 2.6]]);
    case "gewitter": return grau(5, 5, 38) + blitz("M26,24 L17,37 H23.5 L20,47 L32,33 H25.5 L30,24 Z") + tropfen(2, 6, 3, 38);
    case "hagel": return grau(5, 5, 38) + blitz("M24,24 L16,35 H22 L19,44 L30,31 H24 L28,24 Z") + kugeln(hell ? "#4f8fce" : "#dff0ff", [[35, 35, 3], [38, 43, 2.4], [12, 40, 2.6]]);
  }
}

/** Symbol als Teil einer größeren Zeichnung; g ist die Kantenlänge. */
export const symbol = (x: number, y: number, g: number, art: Wetterart, tag: boolean, modus: Modus): string =>
  `<g transform="translate(${z(x)} ${z(y)}) scale(${z(g / FELD, 3)})">${form(art, tag, modus)}</g>`;

/** Symbol für sich allein. */
export const zeichneSymbol = (art: Wetterart, tag: boolean, modus: Modus): string =>
  `<svg class="zeichnung" viewBox="0 0 ${FELD} ${FELD}" aria-hidden="true">${form(art, tag, modus)}</svg>`;
