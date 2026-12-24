// Der Mond mit seiner Phase: 0 Neumond, 0,5 Vollmond, gegen 1 wieder Neumond.
import { bildfarbe, type Modus } from "./farben";
import { kennung, z } from "./svg";

// Dunkle Flecken: Lage zur Mitte und Halbmesser, in Mondradien
const FLECKEN = [[-0.3, -0.35, 0.27], [0.18, -0.38, 0.17], [0.36, -0.1, 0.19], [-0.42, 0.05, 0.24], [-0.12, 0.3, 0.17], [0.52, -0.38, 0.09], [0.12, 0.02, 0.1]];

export function mondbild(cx: number, cy: number, r: number, phase: number, modus: Modus): string {
  const [schein, licht] = [kennung(), kennung()];
  const f = (hex: string) => bildfarbe(hex, modus);
  const w = Math.cos(phase * 2 * Math.PI);
  const zunehmend = phase < 0.5;
  // Beleuchtete Fläche: Halbkreis am Rand, dazu die Ellipse der Schattengrenze
  const [x, oben, unten, rx, rr] = [z(cx), z(cy - r), z(cy + r), z(Math.abs(w) * r, 2), z(r, 2)];
  const pfad = `M${x},${oben} A${rr},${rr} 0 0 ${zunehmend ? 1 : 0} ${x},${unten} A${rx},${rr} 0 0 ${zunehmend === w > 0 ? 0 : 1} ${x},${oben} Z`;
  const flecken = FLECKEN.map(([dx, dy, q]) => `<circle cx="${z(cx + dx * r)}" cy="${z(cy + dy * r)}" r="${z(q * r)}"/>`).join("");
  const kreis = (rest: string) => `<circle cx="${x}" cy="${z(cy)}" r="${rr}" ${rest}/>`;
  return `<defs><radialGradient id="${schein}" cx=".42" cy=".38"><stop offset="0" stop-color="${f("#fffdf2")}"/><stop offset=".75" stop-color="${f("#dcd9cc")}"/><stop offset="1" stop-color="${f("#a9a89f")}"/></radialGradient><clipPath id="${licht}"><path d="${pfad}"/></clipPath></defs>`
    + `${kreis(`fill="${f("#2c333d")}"`)}<g fill="${f("#232932")}">${flecken}</g><g clip-path="url(#${licht})">${kreis(`fill="url(#${schein})"`)}<g fill="${f("#b9b7aa")}" opacity=".75">${flecken}</g></g>`;
}
