// Tage: Säulen von Tief bis Hoch in Temperaturfarbe, darunter der Regen. Niedrig ohne Säulen, schmal und hoch als
// Zeilen, ganz klein nur morgen.
import type { Wetterart } from "../kern/gemeinsam";
import { FELD, MARKIERT, TEXT, TEXT_2, TEXT_3, wertfarbe, type Modus } from "./farben";
import { kennung, klemme, text, wertverlauf, z, ZEICHENBREITE, zeichnung, zeile } from "./svg";
import { symbol } from "./symbol";

export interface Tagwert {
  name: string;
  hoch: number;
  tief: number;
  art: Wetterart;
  mm: number;
}

const HOECHSTENS = 7;
const SCHMAL = 200; // Breite
const ZEILE_MIN = 32;
const MIN_SPANNE = 8; // Grad
const REGEN_AB = 0.1; // mm
const SYMBOL_Y = 32; // die Strahlen der Sonne reichen bis an den oberen Rand des Symbols

const alsGrad = (t: number): string => `${Math.round(t) || 0}°`;
const regenText = (mm: number): string => (mm < REGEN_AB ? "" : mm >= 9.5 ? String(Math.round(mm)) : mm.toFixed(1).replace(".", ","));
const amWochenende = (t: Tagwert): boolean => t.name === "Sa" || t.name === "So";
const regenfarbe = (mm: number, modus: Modus): string => wertfarbe("regen", mm / 5, modus, true);

function spanneVon(tage: Tagwert[]): [tief: number, spanne: number] {
  const tief = Math.min(...tage.map((t) => t.tief));
  return [tief, Math.max(MIN_SPANNE, Math.max(...tage.map((t) => t.hoch)) - tief)];
}

function morgen(t: Tagwert, b: number, h: number, modus: Modus): string {
  const g = klemme(h - 84, 26, 40);
  return text(10, 21, "Morgen", 14.5, { dicke: 600, farbe: TEXT_2, platz: b - g - 22 })
    + symbol(b - g - 8, 7, g, t.art, true, modus)
    + text(9, h - 36, alsGrad(t.hoch), klemme(h - 80, 30, 42), { dicke: 700, farbe: wertfarbe("temp", t.hoch, modus, true), fest: true })
    + zeile(10, h - 13, [[alsGrad(t.tief), 16, { farbe: TEXT_2, dicke: 600 }], [t.mm >= REGEN_AB ? `${regenText(t.mm)} mm` : "trocken", 14.5, { farbe: t.mm >= REGEN_AB ? regenfarbe(t.mm, modus) : TEXT_2, dicke: 600, platz: b - 58 }]]);
}

function zeilen(tage: Tagwert[], b: number, h: number, modus: Modus): string {
  const anzahl = Math.min(tage.length, Math.floor((h - 8) / ZEILE_MIN));
  const hoehe = Math.min(56, (h - 8) / anzahl);
  const liste = tage.slice(0, anzahl);
  const [tief, spanne] = spanneVon(liste);
  const mitBalken = hoehe >= 48;
  // Alle Zeilen in derselben Größe: Die längste Zahl bestimmt sie
  const laengste = Math.max(...liste.map((t) => alsGrad(t.hoch).length));
  const g = Math.min(16.5, (b - 93) / (laengste * ZEICHENBREITE));
  let bild = "";
  liste.forEach((t, k) => {
    const y = 4 + hoehe * (k + 0.5);
    const grund = y + (mitBalken ? 1 : 6);
    if (k === 0) bild += `<rect x="4" y="${z(y - hoehe / 2)}" width="${z(b - 8)}" height="${z(hoehe)}" rx="6" style="fill:${MARKIERT}"/>`;
    bild += text(8, grund, t.name, 15, { dicke: 700, farbe: amWochenende(t) ? TEXT : TEXT_2, platz: 20 })
      + symbol(29, grund - 18, 24, t.art, true, modus)
      + text(b - 38, grund, alsGrad(t.hoch), g, { anker: "end", dicke: 700 })
      + text(b - 7, grund, alsGrad(t.tief), 14, { anker: "end", farbe: TEXT_2, platz: 29 });
    if (!mitBalken) return;
    const id = kennung();
    const x = (v: number) => 10 + ((v - tief) / spanne) * (b - 20);
    const stufen = Array.from({ length: 5 }, (_, i) => `<stop offset="${i / 4}" stop-color="${wertfarbe("temp", t.tief + ((t.hoch - t.tief) * i) / 4, modus)}"/>`);
    bild += `<defs><linearGradient id="${id}">${stufen.join("")}</linearGradient></defs><rect x="10" y="${z(y + 13)}" width="${z(b - 20)}" height="5" rx="2.5" style="fill:${FELD}"/><rect x="${z(x(t.tief))}" y="${z(y + 13)}" width="${z(Math.max(6, x(t.hoch) - x(t.tief)))}" height="5" rx="2.5" fill="url(#${id})"/>`;
  });
  return bild;
}

function saeulen(tage: Tagwert[], b: number, h: number, modus: Modus): string {
  const anzahl = Math.min(HOECHSTENS, tage.length, Math.floor((b - 12) / 38));
  const liste = tage.slice(0, anzahl);
  const s = (b - 12) / anzahl;
  const platz = s - 3;
  const mitRegen = h >= 128;
  const mitSaeule = h >= 200;
  const g = klemme(h - (mitRegen ? 106 : 68) - (SYMBOL_Y - 28), 24, Math.min(40, s - 4));
  const [tief, spanne] = spanneVon(liste);
  const [oben, unten] = [SYMBOL_Y + g + 34, h - 74];
  const y = (t: number) => unten - ((t - tief) / spanne) * (unten - oben);
  const id = kennung();
  const dicke = klemme(s * 0.24, 10, 18);
  let bild = mitSaeule ? `<defs>${wertverlauf(id, "temp", tief, y(tief), tief + spanne, y(tief + spanne), modus)}</defs>` : "";
  liste.forEach((t, k) => {
    const x = 6 + s * (k + 0.5);
    if (k === 0) bild += `<rect x="6" y="4" width="${z(s)}" height="${z(h - 8)}" rx="6" style="fill:${MARKIERT}"/>`;
    bild += text(x, 23, k === 0 && s >= 48 ? "heute" : t.name, 15.5, { anker: "middle", dicke: 700, farbe: amWochenende(t) ? TEXT : TEXT_2, platz })
      + symbol(x - g / 2, SYMBOL_Y, g, t.art, true, modus);
    if (mitSaeule) {
      const von = y(t.hoch);
      const bis = Math.max(von + dicke, y(t.tief));
      bild += `<rect x="${z(x - dicke / 2)}" y="${z(von)}" width="${z(dicke)}" height="${z(bis - von)}" rx="${z(dicke / 2)}" fill="url(#${id})"/>`
        + text(x + 2, von - 7, alsGrad(t.hoch), 18, { anker: "middle", dicke: 700, platz })
        + text(x + 2, bis + 18, alsGrad(t.tief), 16, { anker: "middle", farbe: TEXT_2, platz });
    } else {
      const zeileY = SYMBOL_Y + g + 17;
      bild += text(x, zeileY, alsGrad(t.hoch), 17, { anker: "middle", dicke: 700, platz })
        + text(x, zeileY + 18, alsGrad(t.tief), 14.5, { anker: "middle", farbe: TEXT_2, platz });
    }
    if (mitRegen && t.mm >= REGEN_AB) {
      bild += text(x, h - (mitSaeule ? 24 : 10), regenText(t.mm), 16, { anker: "middle", dicke: 700, farbe: regenfarbe(t.mm, modus), platz })
        + (mitSaeule ? text(x, h - 10, "mm", 12.5, { anker: "middle", farbe: TEXT_3, platz }) : "");
    }
  });
  return bild;
}

export function zeichneTage(tage: Tagwert[], b: number, h: number, modus: Modus): string {
  const heute = tage[0];
  const name = heute ? `${tage.length} Tage, heute ${alsGrad(heute.tief)} bis ${alsGrad(heute.hoch)}` : "Keine Tage";
  if (!heute) return zeichnung(b, h, "", name);
  if (b < SCHMAL) return zeichnung(b, h, h < 180 && tage[1] ? morgen(tage[1], b, h, modus) : zeilen(tage, b, h, modus), name);
  return zeichnung(b, h, saeulen(tage, b, h, modus), name);
}
