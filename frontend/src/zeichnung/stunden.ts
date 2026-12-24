// Stunden: niedrig als Spalten, schmal und hoch als Zeilen, sonst als Verlauf mit farbiger Temperaturlinie,
// Regensäulen und dunkel hinterlegter Nacht.
import type { Wetterart } from "../kern/gemeinsam";
import { MARKIERT, TEXT, TEXT_2, wertfarbe, FLAECHE, type Modus } from "./farben";
import { kennung, klemme, kurve, text, wertverlauf, z, zeichnung } from "./svg";
import { symbol } from "./symbol";

export interface Stundenwert {
  uhr: string;
  temp: number;
  art: Wetterart;
  wort: string;
  tag: boolean;
  mm: number;
  prozent: number;
  wind: number;
  grad: number;
}

const RAND = 16;
const NASS_AB = 0.05;
const PROZENT_AB = 10;
const VERLAUF_AB = 140; // Höhe
const GERAEUMIG_AB = 220; // Höhe; darunter rücken Symbole und Linie zusammen
const MIN_SPANNE = 6; // Grad; eine fast gleiche Temperatur soll nicht wie ein Sprung aussehen

const alsGrad = (t: number): string => `${Math.round(t) || 0}°`;
const komma = (x: number): string => x.toFixed(1).replace(".", ",");
const prozentText = (s: Stundenwert): string => (s.prozent >= PROZENT_AB ? `${Math.round(s.prozent / 5) * 5} %` : "");

/** Stunde an einer Stelle des Verlaufs (0 links bis 1 rechts), für Maus und Finger. */
export const stundeBei = (anteil: number, b: number, anzahl: number): number =>
  klemme(Math.round(((anteil * b - RAND) / (b - 2 * RAND)) * (anzahl - 1)), 0, anzahl - 1);

/** Zeigt die Kachel in dieser Größe den Verlauf, in dem man Stunden abfahren kann? */
export const istVerlauf = (b: number, h: number): boolean => b >= 230 && h >= VERLAUF_AB;

function spalten(reihe: Stundenwert[], b: number, h: number, modus: Modus): string {
  const anzahl = Math.max(2, Math.floor((b - 12) / 56));
  const schritt = anzahl > 4 && reihe.length > anzahl * 2 ? 2 : 1;
  const s = (b - 12) / anzahl;
  const mitProzent = h >= 104;
  const g = klemme(h - (mitProzent ? 86 : 62), 22, 40);
  const oben = 20 + Math.max(0, (h - g - (mitProzent ? 74 : 54)) / 2);
  let bild = `<rect x="6" y="4" width="${z(s)}" height="${z(h - 8)}" rx="6" style="fill:${MARKIERT}"/>`;
  for (let k = 0; k < anzahl && k * schritt < reihe.length; k++) {
    const q = reihe[k * schritt];
    const x = 6 + s * (k + 0.5);
    const platz = s - 4;
    const y = oben + 4 + g + 20;
    bild += text(x, oben, k ? q.uhr : "jetzt", 14.5, { anker: "middle", dicke: k ? 500 : 700, farbe: TEXT_2, platz })
      + symbol(x - g / 2, oben + 5, g, q.art, q.tag, modus)
      + text(x, y, alsGrad(q.temp), 19, { anker: "middle", dicke: 700, farbe: wertfarbe("temp", q.temp, modus, true), platz });
    if (mitProzent) bild += text(x, y + 20, prozentText(q), 14, { anker: "middle", dicke: 600, farbe: wertfarbe("regen", 1, modus, true), platz });
  }
  return bild;
}

function zeilen(reihe: Stundenwert[], b: number, h: number, modus: Modus): string {
  const anzahl = Math.max(1, Math.floor((h - 8) / 31));
  const schritt = reihe.length > anzahl * 2 ? 2 : 1;
  const hoehe = (h - 8) / anzahl;
  const mitProzent = b >= 150;
  let bild = "";
  for (let k = 0; k < anzahl && k * schritt < reihe.length; k++) {
    const q = reihe[k * schritt];
    const y = 4 + hoehe * (k + 0.5);
    if (k === 0) bild += `<rect x="0" y="${z(y - hoehe / 2)}" width="${z(b)}" height="${z(hoehe)}" rx="6" style="fill:${MARKIERT}"/>`;
    bild += text(6, y + 5, k ? q.uhr : "jetzt", 14.5, { dicke: k ? 500 : 700, farbe: TEXT_2, platz: 36 })
      + symbol(44, y - 13, 26, q.art, q.tag, modus)
      + text(mitProzent ? 106 : b - 6, y + 6, alsGrad(q.temp), 17, { anker: "end", dicke: 700, farbe: wertfarbe("temp", q.temp, modus, true), platz: 32 });
    if (mitProzent) bild += text(b - 4, y + 5, prozentText(q), 13.5, { anker: "end", dicke: 600, farbe: wertfarbe("regen", 1, modus, true), platz: b - 112 });
  }
  return bild;
}

/** Abstand der beschrifteten Stunden: so eng, wie die Schrift es erlaubt, in Schritten, die man mitzählen kann. */
function beschriftungsschritt(jeStunde: number): number {
  return [1, 2, 3, 4, 6, 8].find((n) => n * jeStunde >= 46) ?? 12;
}

function verlauf(reihe: Stundenwert[], b: number, h: number, modus: Modus, marke: number): string {
  const n = reihe.length;
  const m = klemme(marke, 0, n - 1);
  const x = (i: number) => RAND + ((b - 2 * RAND) * i) / Math.max(1, n - 1);
  const mitWind = h >= 310;
  const eng = h < GERAEUMIG_AB;
  const boden = h - (mitWind ? 96 : eng ? 28 : 40); // Fuß der Regensäulen
  const g = eng ? 26 : 34;
  const symbolY = eng ? 28 : 36;
  const oben = symbolY + g + (eng ? 22 : 28);
  const unten = Math.max(oben + 20, boden - (eng ? 22 : 58));
  const regenhoehe = eng ? 26 : 42;
  const temps = reihe.map((s) => s.temp);
  const tief = Math.min(...temps);
  const spanne = Math.max(MIN_SPANNE, Math.max(...temps) - tief);
  const y = (t: number) => unten - ((t - tief) / spanne) * (unten - oben);
  const [linie, blass, maske] = [kennung(), kennung(), kennung()];
  const punkte = reihe.map((s, i): [number, number] => [x(i), y(s.temp)]);

  let bild = `<defs>${wertverlauf(linie, "temp", tief, y(tief), tief + spanne, y(tief + spanne), modus)}<linearGradient id="${blass}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient><mask id="${maske}"><rect y="${oben - 12}" width="${z(b)}" height="${z(boden - oben + 12)}" fill="url(#${blass})"/></mask></defs>`;
  // Nacht als zusammenhängende Streifen
  for (let i = 0; i < n; i++) {
    if (reihe[i].tag || (i && !reihe[i - 1].tag)) continue;
    let bis = i;
    while (bis < n && !reihe[bis].tag) bis++;
    const [links, rechts] = [i ? x(i) : 0, bis >= n ? b : x(bis)];
    bild += `<rect x="${z(links)}" y="0" width="${z(rechts - links)}" height="${z(boden + 8)}" style="fill:${MARKIERT}"/>`;
  }
  const saeule = klemme((x(1) - x(0)) * 0.7, 4, 16);
  reihe.forEach((s, i) => {
    if (s.mm < NASS_AB) return;
    const hoehe = 5 + klemme(Math.log1p(s.mm) / Math.log(16), 0, 1) * regenhoehe;
    bild += `<rect x="${z(x(i) - saeule / 2)}" y="${z(boden - hoehe)}" width="${z(saeule)}" height="${z(hoehe)}" rx="${z(Math.min(3, saeule / 2))}" fill="${wertfarbe("regen", s.mm, modus)}" opacity="${z(0.45 + s.prozent / 182, 2)}"/>`;
  });
  bild += `<g mask="url(#${maske})"><path d="${kurve(punkte)} L${z(x(n - 1))},${z(boden)} L${RAND},${z(boden)} Z" fill="url(#${linie})"/></g><path d="${kurve(punkte)}" fill="none" stroke="url(#${linie})" stroke-width="3.6" stroke-linecap="round"/>`;

  const schritt = beschriftungsschritt(x(1) - x(0));
  const platz = schritt * (x(1) - x(0)) - 6;
  for (let k = Math.floor(schritt / 2); k < n; k += schritt) {
    if (x(k) < 20 || x(k) > b - 16) continue;
    const s = reihe[k];
    bild += symbol(x(k) - g / 2, symbolY, g, s.art, s.tag, modus);
    if (Math.abs(x(k) - x(m)) > 36) bild += text(klemme(x(k), 24, b - 24), y(s.temp) - 10, alsGrad(s.temp), 16, { anker: "middle", dicke: 700, farbe: wertfarbe("temp", s.temp, modus, true), platz });
    if (mitWind) {
      bild += text(x(k), h - 68, prozentText(s), 13.5, { anker: "middle", dicke: 600, farbe: wertfarbe("regen", 1, modus, true), platz })
        + `<path d="M0,-7 L5,6 L0,3 L-5,6 Z" transform="translate(${z(x(k) - 11)} ${z(h - 45)}) rotate(${z(s.grad + 180)})" fill="${wertfarbe("wind", s.wind, modus)}"/>`
        + text(x(k), h - 40, Math.round(s.wind), 14.5, { dicke: 600, platz: platz / 2 });
    }
    bild += text(x(k), h - (eng ? 8 : 13), s.uhr, 14.5, { anker: "middle", farbe: TEXT_2, platz });
  }

  const s = reihe[m];
  const regen = s.mm >= NASS_AB ? `, ${komma(s.mm)} mm` : "";
  bild += `<path d="M${z(x(m))},${symbolY - 4} V${z(boden + 4)}" stroke-width="1.6" opacity=".55" style="stroke:${TEXT}"/><circle cx="${z(x(m))}" cy="${z(y(s.temp))}" r="6" stroke-width="2.5" style="fill:${TEXT};stroke:${FLAECHE}"/>`
    + text(klemme(x(m), 28, b - 28), y(s.temp) - 13, alsGrad(s.temp), 19, { anker: "middle", dicke: 700, klasse: "z-rand", platz: 50 })
    + text(10, 21, m ? `${s.uhr} Uhr` : "Jetzt", 14.5, { dicke: 700, platz: 62 })
    + text(b - 10, 21, `${s.wort}${regen}`, 14.5, { anker: "end", dicke: 600, farbe: TEXT_2, platz: b - 86 });
  return bild;
}

/** marke: Stunde, an der der Strich steht (0 = jetzt). */
export function zeichneStunden(reihe: Stundenwert[], b: number, h: number, modus: Modus, marke = 0): string {
  const name = reihe.length ? `Nächste ${reihe.length} Stunden, jetzt ${alsGrad(reihe[0].temp)}` : "Keine Stunden";
  if (!reihe.length) return zeichnung(b, h, "", name);
  const bild = istVerlauf(b, h) ? verlauf(reihe, b, h, modus, marke) : h >= 170 ? zeilen(reihe, b, h, modus) : spalten(reihe, b, h, modus);
  return zeichnung(b, h, bild, name);
}
