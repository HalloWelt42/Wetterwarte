// Eigene Aufzeichnung gegen das Klima: Abweichung der Temperatur (Skala, Säulen je Monat, Tagesverlauf über dem
// üblichen Band) und Regen als Gläser mit gestrichelter Linie beim üblichen Maß.
import { eingepasst, glas, istSchmal, mittig, titel } from "./bausteine";
import { bildfarbe, FELD, FLAECHE, MARKIERT, TEXT, TEXT_2, TEXT_3, wertfarbe, type Modus } from "./farben";
import { kennung, klemme, text, z } from "./svg";

export interface Klimatag {
  datum: string;
  wert: number | null;
  ueblich: number;
  unten: number;
  oben: number;
  /** Kurzname des Monats, der an diesem Tag beginnt. */
  beginn: string | null;
}

export interface Klimawerte {
  monat: string;
  abweichung: number;
  wort: string;
  /** Ältester zuerst. */
  monate: { name: string; abweichung: number }[];
  tage: Klimatag[];
  zeitraum: string;
}

export interface Regenvergleich {
  monat: string;
  prozent: number;
  monate: { name: string; ist: number; ueblich: number }[];
}

const SKALA = 5;
const JE_TAG = 1.7; // so viel Breite braucht ein Tag im Verlauf mindestens
const VERLAUF_AB = 176;

export const mitVorzeichen = (v: number, stellen = 1): string => {
  const t = Math.abs(v).toFixed(stellen).replace(".", ",");
  return Number(Math.abs(v).toFixed(stellen)) === 0 ? t : `${v > 0 ? "+" : "-"}${t}`;
};

function abweichungsfeld(w: Klimawerte, modus: Modus): string {
  const x = 61 + (klemme(w.abweichung, -SKALA, SKALA) / SKALA) * 49;
  const id = kennung();
  const stufen = Array.from({ length: 11 }, (_, k) => `<stop offset="${k / 10}" stop-color="${wertfarbe("abw", k - SKALA, modus)}"/>`).join("");
  return titel(w.monat, 104) + text(8, 62, `${mitVorzeichen(w.abweichung)}°`, 36, { dicke: 700, farbe: wertfarbe("abw", w.abweichung, modus, true), fest: true, platz: 106 })
    + text(10, 83, w.wort, 15.5, { dicke: 600, platz: 104 })
    + `<defs><linearGradient id="${id}">${stufen}</linearGradient></defs><rect x="12" y="98" width="98" height="8" rx="4" fill="url(#${id})"/><path d="M61,95 v14" stroke-width="2" style="stroke:${TEXT}"/>`
    + `<circle cx="${z(x)}" cy="102" r="8.5" style="fill:${FLAECHE}"/><circle cx="${z(x)}" cy="102" r="6" style="fill:${TEXT}"/>`;
}

function saeulen(w: Klimawerte, x0: number, x1: number, h: number, modus: Modus): string {
  const monate = w.monate.slice(-Math.max(1, Math.floor((x1 - x0) / 38)));
  const s = Math.min(64, (x1 - x0) / monate.length);
  const links = x1 - s * monate.length;
  const mitte = (h - 20) / 2 + 6;
  const [hoch, tief] = [Math.max(0, ...monate.map((m) => m.abweichung)), Math.min(0, ...monate.map((m) => m.abweichung))];
  // Nulllinie so legen, dass beide Seiten samt Zahl Platz haben
  const platz = h - 24 - 40;
  const spanne = Math.max(3, hoch - tief);
  const null_ = hoch - tief < 3 ? mitte + ((hoch + tief) / 2) * (platz / spanne) : 22 + (hoch / spanne) * platz;
  let bild = `<path d="M${z(links)},${z(null_)} H${z(x1)}" stroke-width="2" style="stroke:${FELD}"/>`;
  monate.forEach((m, i) => {
    const x = links + s * (i + 0.5);
    const hoehe = Math.max(3, (Math.abs(m.abweichung) / spanne) * platz);
    const hoch_ = m.abweichung > 0;
    bild += `<rect x="${z(x - s * 0.3)}" y="${z(hoch_ ? null_ - hoehe : null_)}" width="${z(s * 0.6)}" height="${z(hoehe)}" rx="3" fill="${wertfarbe("abw", m.abweichung, modus)}"/>`
      + text(x, hoch_ ? null_ - hoehe - 5 : null_ + hoehe + 14, mitVorzeichen(m.abweichung), 13.5, { anker: "middle", dicke: 700, platz: s - 1 })
      + text(x, h - 7, m.name, 13.5, { anker: "middle", farbe: TEXT_2, platz: s - 3 });
  });
  return bild;
}

function abweichungBreit(w: Klimawerte, b: number, h: number, modus: Modus): string {
  const y = (h - 122) / 2;
  const links = `<g transform="translate(0 ${z(y)})">${text(8, 58, `${mitVorzeichen(w.abweichung)}°`, 38, { dicke: 700, farbe: wertfarbe("abw", w.abweichung, modus, true), fest: true, platz: 106 })}${text(10, 81, w.wort, 15.5, { dicke: 600, platz: 104 })}${text(10, 103, `im ${w.monat}`, 14.5, { farbe: TEXT_2, platz: 104 })}</g>`;
  return links + saeulen(w, 122, b - 10, h, modus);
}

/** Anteil der Fläche, den der Tagesverlauf einnimmt, und welche Tage hineinpassen. */
function tagesrahmen(anzahl: number, b: number): { x0: number; x1: number; von: number } {
  const [x0, x1] = [38, b - 12];
  return { x0, x1, von: Math.max(0, anzahl - Math.floor((x1 - x0) / JE_TAG)) };
}

/** Tag unter dem Zeiger, als Stelle in der ganzen Reihe. */
export function tagBei(anteil: number, b: number, h: number, anzahl: number): number | null {
  if (!istTagesverlauf(b, h) || anzahl < 2) return null;
  const { x0, x1, von } = tagesrahmen(anzahl, b);
  return von + klemme(Math.round(((anteil * b - x0) / (x1 - x0)) * (anzahl - 1 - von)), 0, anzahl - 1 - von);
}

export const istTagesverlauf = (b: number, h: number): boolean => b >= 230 && h >= VERLAUF_AB;

const grad = (v: number): string => `${v.toFixed(1).replace(".", ",").replace(/^-0,0$/, "0,0")}°`;

function tagesverlauf(w: Klimawerte, b: number, h: number, modus: Modus, marke: number | null): string {
  const { x0, x1, von } = tagesrahmen(w.tage.length, b);
  const tage = w.tage.slice(von);
  const werte = tage.flatMap((t) => [t.unten, t.oben, ...(t.wert === null ? [] : [t.wert])]);
  const [mi, ma] = [Math.floor(Math.min(...werte) / 5) * 5, Math.ceil(Math.max(...werte) / 5) * 5];
  const [oben, unten] = [62, h - 30];
  const x = (i: number) => x0 + ((x1 - x0) * i) / Math.max(1, tage.length - 1);
  const y = (v: number) => unten - ((v - mi) / (ma - mi || 1)) * (unten - oben);
  const linie = (fn: (t: Klimatag) => number) => tage.map((t, i) => `${z(x(i))},${z(y(fn(t)))}`);
  const mitte = linie((t) => t.ueblich);

  // Fehlende Tage trennen die eigene Linie in Stücke
  const stuecke: number[][] = [];
  tage.forEach((t, i) => {
    if (t.wert === null) return;
    const letztes = stuecke[stuecke.length - 1];
    if (letztes && letztes[letztes.length - 1] === i - 1) letztes.push(i);
    else stuecke.push([i]);
  });
  const eigene = (s: number[]) => s.map((i) => `${z(x(i))},${z(y(tage[i].wert!))}`);
  const flaechen = stuecke.map((s) => `M${eigene(s).join("L")}L${s.map((i) => mitte[i]).reverse().join("L")}Z`).join("");
  const id = kennung();
  const farbe = (hex: string) => bildfarbe(hex, modus);

  const gewaehlt = marke === null ? null : tage[marke - von];
  const kopf = gewaehlt
    ? titel(`${Number(gewaehlt.datum.slice(8))}.${Number(gewaehlt.datum.slice(5, 7))}.`, 60) + text(b - 12, 21, gewaehlt.wert === null ? "keine Aufzeichnung" : `${grad(gewaehlt.wert)}, üblich ${grad(gewaehlt.ueblich)}`, 15, { anker: "end", dicke: 600, platz: b - 90 })
    : text(9, 27, `${mitVorzeichen(w.abweichung)}°`, 25, { dicke: 700, farbe: wertfarbe("abw", w.abweichung, modus, true), fest: true }) + text(b - 12, 21, `${w.monat} ${w.wort}`, 15, { anker: "end", dicke: 600, platz: b - 100 });
  const legende = `<path d="M10,45 h16" stroke-width="2.4" style="stroke:${TEXT}"/>${text(31, 50, "aufgezeichnet", 13.5, { farbe: TEXT_2, platz: 86 })}<path d="M${b - 114},45 h16" stroke-width="2.2" stroke-dasharray="5 4" style="stroke:${TEXT_2}"/>${text(b - 93, 50, w.zeitraum, 13.5, { farbe: TEXT_2, platz: 82 })}`;

  let raster = "";
  const schritt = ma - mi > 20 ? 10 : 5;
  for (let v = Math.ceil(mi / schritt) * schritt; v <= ma; v += schritt) raster += `<path d="M${x0},${z(y(v))} H${z(x1)}" stroke-width="1.2" style="stroke:${MARKIERT}"/>${text(32, y(v) + 5, `${v}°`, 13, { anker: "end", farbe: TEXT_3, platz: 28 })}`;
  const monate = tage.map((t, i) => (t.beginn && x(i) < x1 - 22 ? text(x(i) + 2, h - 9, t.beginn, 13.5, { farbe: TEXT_2, platz: 34 }) : ""));

  return kopf + legende + raster
    + `<path d="M${linie((t) => t.oben).join("L")}L${linie((t) => t.unten).reverse().join("L")}Z" opacity=".5" style="fill:${FELD}"/>`
    + `<defs><clipPath id="${id}o"><path d="M${x0},0 L${mitte.join("L")} L${z(x1)},0 Z"/></clipPath><clipPath id="${id}u"><path d="M${x0},${h} L${mitte.join("L")} L${z(x1)},${h} Z"/></clipPath></defs>`
    + `<path d="${flaechen}" fill="${farbe("#ff6a3a")}" opacity=".75" clip-path="url(#${id}o)"/><path d="${flaechen}" fill="${farbe("#3f8cff")}" opacity="${modus === "nacht" ? 0.45 : 0.75}" clip-path="url(#${id}u)"/>`
    + `<path d="M${mitte.join("L")}" fill="none" stroke-width="2.2" stroke-dasharray="5 4" style="stroke:${TEXT_2}"/>`
    + stuecke.map((s) => `<path d="M${eigene(s).join("L")}" fill="none" stroke-width="1.7" stroke-linejoin="round" style="stroke:${TEXT}"/>`).join("")
    + (gewaehlt ? `<path d="M${z(x(marke! - von))},${oben - 4} V${unten}" stroke-width="1.4" opacity=".6" style="stroke:${TEXT}"/>${gewaehlt.wert === null ? "" : `<circle cx="${z(x(marke! - von))}" cy="${z(y(gewaehlt.wert))}" r="5" stroke-width="2" style="fill:${TEXT};stroke:${FLAECHE}"/>`}` : "")
    + monate.join("");
}

/** marke: Stelle in w.tage, siehe tagBei. */
export function zeichneKlima(w: Klimawerte, b: number, h: number, modus: Modus, marke: number | null = null): string {
  const name = `${w.monat} ${mitVorzeichen(w.abweichung)} Grad gegen das Klimamittel, ${w.wort}`;
  if (istSchmal(b, h)) return eingepasst(b, h, [122, 122], name, (B, H) => mittig(B, H, abweichungsfeld(w, modus)));
  if (istTagesverlauf(b, h) && w.tage.length > 1) return eingepasst(b, h, [b, h], name, (B, H) => tagesverlauf(w, B, H, modus, marke));
  return eingepasst(b, h, [250, 122], name, (B, H) => abweichungBreit(w, B, H, modus));
}

function regenfeld(w: Regenvergleich, modus: Modus): string {
  const m = w.monate[w.monate.length - 1];
  return titel(w.monat, 66) + glas(84, 14, 26, 96, { mm: m.ist, voll: Math.max(m.ist, m.ueblich) * 1.15, marke: m.ueblich }, modus)
    + text(9, 63, `${w.prozent}%`, 31, { dicke: 700, farbe: wertfarbe("regen", (w.prozent / 100) ** 2 * 1.2, modus, true), fest: true, platz: 66 })
    + text(10, 86, "vom", 14, { farbe: TEXT_2, platz: 66 }) + text(10, 104, "üblichen", 14, { farbe: TEXT_2, platz: 66 });
}

function regenBreit(w: Regenvergleich, b: number, h: number, modus: Modus): string {
  const monate = w.monate.slice(-Math.floor((b - 20) / 40));
  const s = Math.min(76, (b - 20) / monate.length);
  const links = (b - s * monate.length) / 2;
  const breite = klemme(s * 0.52, 20, 34);
  const voll = Math.max(1, ...monate.flatMap((m) => [m.ist, m.ueblich])) * 1.05;
  let bild = titel("Regen", 60) + text(b - 11, 21, `${w.prozent} % im ${w.monat}`, 14.5, { anker: "end", dicke: 700, platz: b - 80 });
  monate.forEach((m, i) => {
    const mitte = links + s * (i + 0.5);
    const hoch = h >= 160;
    bild += glas(mitte - breite / 2, 34, breite, h - (hoch ? 78 : 58), { mm: m.ist, voll, marke: m.ueblich }, modus);
    if (hoch) bild += text(mitte, h - 26, `${Math.round(m.ist)} mm`, 13.5, { anker: "middle", dicke: 600, platz: s - 4 });
    bild += text(mitte, h - 8, m.name, 13.5, { anker: "middle", farbe: TEXT_2, platz: s - 4 });
  });
  return bild;
}

export function zeichneKlimaregen(w: Regenvergleich, b: number, h: number, modus: Modus): string {
  const name = `Regen im ${w.monat}: ${w.prozent} % vom üblichen`;
  if (istSchmal(b, h)) return eingepasst(b, h, [122, 122], name, (B, H) => mittig(B, H, regenfeld(w, modus)));
  return eingepasst(b, h, [240, 122], name, (B, H) => regenBreit(w, B, H, modus));
}
