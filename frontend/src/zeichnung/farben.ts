// Farben der Zeichnungen. Flächen und Schrift kommen aus den Variablen der Oberfläche (Desktop und Telefon nennen
// sie gleich), Bild- und Wertfarben von hier. Im Nachtbetrieb bleibt nur Rot, die Helligkeit trägt die Aussage.

export type Modus = "hell" | "dunkel" | "nacht";

export const FLAECHE = "var(--flaeche)";
export const MARKIERT = "var(--flaeche-2)";
export const FELD = "var(--flaeche-3)";
export const TEXT = "var(--text)";
export const TEXT_2 = "var(--text-2)";
export const TEXT_3 = "var(--text-3)";

const NACHT_DUNKEL = "#0a0101";
const NACHT_MITTE = "#a8301f";
const NACHT_HELL = "#e0412f";

type Stufe = [wert: number, farbe: string];

const FARBEN = {
  /** Windgeschwindigkeit in km/h: ruhig grau und blau, Sturm rot, Orkan violett. */
  wind: [[0, "#8fa3b5"], [12, "#43b8d8"], [28, "#38c98b"], [45, "#d8cc38"], [62, "#ff9d2e"], [85, "#ff4b3a"], [118, "#d03bd6"]],
  /** Temperatur in Grad: Frost violett und blau, mild grün, Hitze rot. */
  temp: [[-20, "#b58cff"], [-8, "#8d8bff"], [0, "#4f9dff"], [7, "#2fc0dc"], [13, "#35c98a"], [19, "#a5cf3a"], [25, "#ffb62e"], [31, "#ff7a2f"], [37, "#ff3d3d"], [42, "#e0218a"]],
  /** Regen in mm je Stunde. */
  regen: [[0, "#5fb4ff"], [1, "#2f8bff"], [5, "#2560e0"], [15, "#7a45e6"], [40, "#d03bd6"]],
} satisfies Record<string, Stufe[]>;

export type Farbreihe = keyof typeof FARBEN;

const zuRgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const zuHex = (rgb: number[]): string => "#" + rgb.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");

/** Mischt zwei Farben; anteil 0 ergibt a, 1 ergibt b. */
export function mische(a: string, b: string, anteil: number): string {
  const x = zuRgb(a);
  const y = zuRgb(b);
  return zuHex(x.map((v, i) => v + (y[i] - v) * anteil));
}

/** Feste Bildfarbe (Himmel, Gras, Stoff) im gewählten Modus. */
export function bildfarbe(hex: string, modus: Modus): string {
  if (modus !== "nacht") return hex;
  const [r, g, b] = zuRgb(hex);
  return mische(NACHT_DUNKEL, NACHT_HELL, Math.min(1, ((0.3 * r + 0.59 * g + 0.11 * b) / 255) * 0.82));
}

/** Schrift, die auf einem Bild steht. */
export const schriftAufBild = (modus: Modus): string => (modus === "nacht" ? NACHT_HELL : "#ffffff");

/** Farbe zu einem Wert; als Schrift auf hellem Grund abgedunkelt, auf dunklem aufgehellt, damit sie lesbar bleibt. */
export function wertfarbe(reihe: Farbreihe, wert: number, modus: Modus, schrift = false): string {
  const stufen: Stufe[] = FARBEN[reihe];
  const letzte = stufen[stufen.length - 1];
  if (modus === "nacht") {
    const anteil = (wert - stufen[0][0]) / (letzte[0] - stufen[0][0]);
    return mische(NACHT_MITTE, NACHT_HELL, Math.max(0, Math.min(1, anteil)));
  }
  const i = stufen.findIndex(([ab]) => wert <= ab);
  let farbe = letzte[1];
  if (i === 0) farbe = stufen[0][1];
  else if (i > 0) farbe = mische(stufen[i - 1][1], stufen[i][1], (wert - stufen[i - 1][0]) / (stufen[i][0] - stufen[i - 1][0]));
  if (!schrift) return farbe;
  if (modus === "hell") return mische(farbe, "#000820", 0.36);
  return reihe === "regen" ? mische(farbe, "#ffffff", 0.22) : farbe;
}

export const windfarbe = (kmh: number, modus: Modus, schrift = false): string => wertfarbe("wind", kmh, modus, schrift);
