// Die acht Pollenpflanzen des Wetterdienstes, je in einem Feld von 44 x 44. blatt trägt die Farbe der Belastung.
type Pflanze = (blatt: string, stiel: string) => string;

const ellipse = (x: number, y: number, rx: number, ry: number, dreh: number, farbe: string): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${dreh} ${x} ${y})" fill="${farbe}"/>`;
const punkt = (x: number, y: number, r: number, farbe: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}"/>`;

function kaetzchen(blatt: string, stiel: string, anzahl: number): string {
  let bild = `<path d="M4,8 Q22,2 40,10" stroke="${stiel}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  for (let k = 0; k < anzahl; k++) {
    const x = 11 + k * 11;
    bild += `<rect x="${x - 3.4}" y="${k === 1 ? 5 : 6}" width="6.8" height="${[24, 28, 21][k]}" rx="3.4" fill="${blatt}"/>`;
    for (let q = 0; q < 4; q++) bild += `<path d="M${x - 3},${11 + q * 5} h6" stroke="${stiel}" stroke-width="1" opacity=".55"/>`;
  }
  return bild;
}

const HALME = [[25, 6, 22], [23, 12, -22], [27, 12, 22], [22, 18, -22], [27, 18, 22], [8, 20, -40], [11, 24, -40], [37, 24, 45], [33, 27, 45]];
const RISPEN = [[22, 5], [10, 18], [14, 22], [34, 18], [30, 22], [14, 10], [18, 14], [30, 10], [26, 14], [22, 12]];

export const PFLANZEN: Record<string, Pflanze> = {
  hasel: (b, s) => kaetzchen(b, s, 3),
  erle: (b, s) => kaetzchen(b, s, 2) + ellipse(34, 17, 4.6, 6, 0, s) + ellipse(39, 25, 4, 5.2, 0, s),
  esche: (b, s) => `<path d="M22,42 V4" stroke="${s}" stroke-width="2.2"/>${[10, 19, 28].map((y) => ellipse(13, y, 8.5, 3.7, 20, b) + ellipse(31, y, 8.5, 3.7, -20, b)).join("")}${ellipse(22, 4.5, 3.6, 6, 0, b)}`,
  birke: (b, s) => `<path d="M22,42 V31" stroke="${s}" stroke-width="2.4"/><path d="M22,3 L36,24 Q33,32 22,33 Q11,32 8,24 Z" fill="${b}"/><path d="M22,8 V33 M22,18 L31,22 M22,18 L13,22 M22,25 L30,28 M22,25 L14,28" stroke="${s}" stroke-width="1.2" opacity=".6"/>`,
  graeser: (b, s) => `<path d="M22,43 Q21,24 25,6 M22,43 Q17,28 8,20 M22,43 Q28,30 37,24" stroke="${s}" stroke-width="2.1" fill="none" stroke-linecap="round"/>${HALME.map(([x, y, d]) => ellipse(x, y, 2.4, 4.4, d, b)).join("")}`,
  roggen: (b, s) => `<path d="M22,43 V8" stroke="${s}" stroke-width="2.2"/>${[8, 13, 18, 23, 28].map((y) => `${ellipse(17.6, y, 3, 5, -28, b)}${ellipse(26.4, y, 3, 5, 28, b)}<path d="M15,${y - 4} L9,${y - 11} M29,${y - 4} L35,${y - 11}" stroke="${s}" stroke-width="1"/>`).join("")}`,
  beifuss: (b, s) => `<path d="M22,43 V5 M22,30 L10,18 M22,30 L34,18 M22,20 L14,10 M22,20 L30,10" stroke="${s}" stroke-width="2" stroke-linecap="round"/>${RISPEN.map(([x, y]) => punkt(x, y, 3, b)).join("")}`,
  ambrosia: (b, s) => `<path d="M22,43 V6" stroke="${s}" stroke-width="2.2"/><path d="M22,40 L7,34 L12,31 L4,24 L13,24 L10,17 L19,24 L22,30 L25,24 L34,17 L31,24 L40,24 L32,31 L37,34 Z" fill="${b}" opacity=".85"/>${[5, 10, 15].map((y) => punkt(22, y, 3.2, b)).join("")}`,
};
