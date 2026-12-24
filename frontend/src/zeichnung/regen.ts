// Regen der nächsten Stunden: Schleier hängen aus einer Wolkendecke, je stärker, desto länger. Bleibt es trocken,
// steht dort das Wetter von jetzt.
import type { Wetterart } from "../kern/gemeinsam";
import { bildfarbe, mische, TEXT, TEXT_2, wertfarbe, type Modus } from "./farben";
import { fallend, wolke } from "./himmel";
import { absatz, kennung, klemme, text, umbruch, z, ZEICHENBREITE, zeichnung, zeile } from "./svg";
import { symbol } from "./symbol";

export interface Regenwerte {
  /** Satz in drei Stücken: "Regen in" 25 "min". */
  vor: string;
  gross: string;
  einheit: string;
  /** Was danach kommt oder wie stark es wird, vom ausführlichen zum kurzen Wort; das erste, das passt, gilt. */
  zusatz: string[];
  /** mm je Stunde in gleichen Schritten ab jetzt. */
  werte: number[];
  schritt_min: number;
  art: Wetterart;
  tag: boolean;
}

const NASS_AB = 0.05;
const STAERKSTER = 25; // mm/h; ab hier hängt der Schleier ganz unten

/** Schritt an einer Stelle des Regenbilds (0 links bis 1 rechts der ganzen Zeichnung), oder null daneben. */
export function schrittBei(anteil: number, b: number, anzahl: number): number | null {
  const [links, rechts] = feld(b);
  const i = Math.floor(((anteil * b - links) / (rechts - links)) * anzahl);
  return i >= 0 && i < anzahl ? i : null;
}

/** Linker und rechter Rand des Regenbilds. */
function feld(b: number): [number, number] {
  return b < 200 ? [0, b] : [klemme(b * 0.42, 118, 170), b - 12];
}

function schleier(w: Regenwerte, x0: number, x1: number, y0: number, y1: number, modus: Modus, marke: number | null): string {
  const breite = (x1 - x0) / w.werte.length;
  const [blass, maske, umriss] = [kennung(), kennung(), kennung()];
  let flaechen = "";
  let pfad = "";
  w.werte.forEach((mmh, k) => {
    if (mmh <= NASS_AB) return;
    const hoehe = klemme(Math.log1p(mmh * 3) / Math.log1p(STAERKSTER * 3), 0.2, 1) * (y1 - y0) + 4;
    const x = z(x0 + k * breite);
    flaechen += `<rect x="${x}" y="${z(y0 - 4)}" width="${z(breite + 0.4)}" height="${z(hoehe)}" fill="${wertfarbe("regen", mmh, modus)}"/>`;
    pfad += `M${x},${z(y0 - 4)} h${z(breite + 0.4)} v${z(hoehe)} h${z(-breite - 0.4)} z`;
  });
  const hell = modus === "hell";
  let decke = "";
  for (let k = 0; k * 30 < x1 - x0; k++) {
    const stueck = w.werte.slice(Math.floor((k * 30) / breite), Math.floor(((k + 1) * 30) / breite) + 1);
    const dunkler = klemme(Math.max(0, ...stueck) / 4, 0, 1);
    decke += wolke(x0 + k * 30 - 6, y0 - 22, 42, mische(hell ? "#c9d5e1" : "#6f7f91", "#59687a", dunkler), mische(hell ? "#9fb0c2" : "#465362", "#2c3746", dunkler), k & 1, modus);
  }
  const strich = marke === null ? "" : `<path d="M${z(x0 + (marke + 0.5) * breite)},${z(y0)} V${z(y1)}" stroke-width="2" style="stroke:${TEXT}"/>`;
  return `<defs><clipPath id="${umriss}"><path d="${pfad}"/></clipPath><linearGradient id="${blass}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient><mask id="${maske}"><rect x="${z(x0)}" y="${z(y0 - 4)}" width="${z(x1 - x0)}" height="${z(y1 - y0 + 8)}" fill="url(#${blass})"/></mask></defs>`
    + `<g mask="url(#${maske})">${flaechen}</g><g clip-path="url(#${umriss})"><g transform="translate(${z(x0)} 0)">${fallend(x1 - x0, y1 + 4, 3, "regen", 4, modus, y0)}</g></g>${decke}${strich}`;
}

/** marke: Schritt, an dem der Strich steht (null = keiner). */
export function zeichneRegen(w: Regenwerte, b: number, h: number, modus: Modus, marke: number | null = null): string {
  const staerkster = Math.max(0, ...w.werte);
  const nass = staerkster > NASS_AB;
  const farbe = nass ? wertfarbe("regen", staerkster, modus, true) : modus === "hell" ? "#2c7a52" : bildfarbe("#5fd39a", modus);
  const gewaehlt = marke === null ? null : w.werte[marke] ?? null;
  const satz = gewaehlt === null ? w : {
    vor: marke ? `in ${marke * w.schritt_min} min` : "jetzt",
    gross: gewaehlt <= NASS_AB ? "trocken" : gewaehlt >= 10 ? String(Math.round(gewaehlt)) : gewaehlt.toFixed(1).replace(".", ","),
    einheit: gewaehlt <= NASS_AB ? "" : "mm/h",
  };
  const name = `${w.vor} ${w.gross} ${w.einheit}`;
  const [x0, x1] = feld(b);
  const schmal = b < 200;
  const platz = schmal ? b - 20 : x0 - 18;
  const wert = (y: number, g: number) => zeile(9, y, [
    [satz.gross, g, { dicke: 700, farbe, fest: true, platz: satz.einheit ? platz * 0.66 : platz }],
    ...(satz.einheit ? [[satz.einheit, 14.5, { farbe: TEXT_2, platz: platz * 0.34 }] as [string, number, object]] : []),
  ]);

  if (schmal) {
    const g = klemme(h * 0.25, 22, 34);
    const vorY = h - g - 12;
    const vor = h >= 110 ? umbruch(satz.vor, platz, 14.5, 2) : [satz.vor];
    const bildbis = vorY - 3 - vor.length * 17;
    const kante = klemme(bildbis - 6, 20, 48);
    const oben = nass
      ? schleier(w, x0, x1, Math.min(20, bildbis * 0.5), Math.max(24, bildbis), modus, marke)
      : symbol(8, 6, kante, w.art, w.tag, modus);
    return zeichnung(b, h, oben + absatz(10, vorY, vor, 14.5, { farbe: TEXT_2, platz }) + wert(h - 11, g), name);
  }

  const mitte = h * 0.5;
  const g = klemme(h * 0.3, 26, 44);
  let bild = absatz(10, mitte - g * 0.42, h >= 88 ? umbruch(satz.vor, platz, 15, 2) : [satz.vor], 15, { farbe: TEXT_2, platz }) + wert(mitte + g * 0.52, g);
  if (h >= 112) bild += text(10, mitte + g * 0.52 + 22, w.zusatz.find((t) => t.length * 14 * ZEICHENBREITE <= platz) ?? "", 14, { farbe: TEXT_2, platz });
  const unten = h - 26;
  if (!nass) {
    const kante = klemme(h - 30, 36, 84);
    return zeichnung(b, h, bild + symbol((x0 + x1) / 2 - kante / 2, h / 2 - kante / 2, kante, w.art, w.tag, modus), name);
  }
  bild += schleier(w, x0, x1, 24, unten - 4, modus, marke);
  const stunden = Math.round((w.werte.length * w.schritt_min) / 60);
  for (let i = 0; i <= stunden; i++) {
    const anker = i === stunden ? "end" : i ? "middle" : undefined;
    bild += text(x0 + ((x1 - x0) * i) / Math.max(1, stunden), h - 9, i ? `${i} h` : "jetzt", 14, { anker, farbe: TEXT_2, platz: 40 });
  }
  return zeichnung(b, h, bild, name);
}
