// Luft: Teilchen schweben in der Kachel, je schlechter die Luft, desto dichter; breit dazu die Schadstoffe als Säulen.
import { FELD, TEXT_2, wertfarbe, type Modus } from "./farben";
import { eingepasst, istSchmal, titel } from "./bausteine";
import { absatz, klemme, text, umbruch, z, zufall } from "./svg";

export interface Schadstoffwert {
  name: string;
  wert: number;
  /** Gleich 100 Prozent. */
  richtwert: number;
}

export interface Luftwerte {
  index: number;
  wort: string;
  stoffe: Schadstoffwert[];
}

const HOECHSTENS_TEILCHEN = 90;
const SAEULE_MIN = 35.5;
/** Ein Schadstoff an seinem Richtwert ist so gefärbt wie dieser Index: Hier endet "mäßig". */
const INDEX_AM_RICHTWERT = 60;

/** Oben links steht der Titel, unten links Zahl und Wort: Dort schwebt nichts, sonst liest man sie schlecht. */
const hinterSchrift = (x: number, y: number, h: number): boolean => (x < 50 && y < 30) || (x < 98 && y > h - 80);

function teilchen(b: number, h: number, index: number, modus: Modus): string {
  const q = zufall(7);
  const anzahl = Math.min(HOECHSTENS_TEILCHEN, Math.round((3 + index * 0.62) * ((b * h) / 14_884)));
  const farbe = wertfarbe("luft", index, modus);
  const gruppen = ["", ""];
  for (let k = 0; k < anzahl; k++) {
    const [x, y, r, deckung] = [q() * b, q() * h, 1 + q() * (1.4 + index / 45), 0.35 + q() * 0.55];
    if (!hinterSchrift(x, y, h)) gruppen[k % 2] += `<circle cx="${z(x)}" cy="${z(y)}" r="${z(r)}" opacity="${z(deckung, 2)}"/>`;
  }
  return `<rect width="${z(b)}" height="${z(h)}" fill="${farbe}" opacity="${z(klemme(index / 420, 0.02, 0.36), 2)}"/><g fill="${farbe}"><g class="z-schwirr">${gruppen[0]}</g><g class="z-schwirr z-anders">${gruppen[1]}</g></g>`;
}

export function zeichneLuft(w: Luftwerte, b: number, h: number, modus: Modus, mitTitel = true): string {
  const farbe = wertfarbe("luft", w.index, modus, true);
  const name = `Luft ${w.wort}, Index ${Math.round(w.index)}`;
  const kopf = mitTitel ? titel("Luft", 90) : "";
  const werte = (H: number, platz: number) => {
    const zeilen = umbruch(w.wort, platz, 15.5, 2);
    return text(9, H - 23 - zeilen.length * 17, Math.round(w.index), 44, { dicke: 700, farbe, fest: true, platz })
      + absatz(10, H - 15, zeilen, 15.5, { dicke: 600, platz });
  };
  if (istSchmal(b, h) || !w.stoffe.length) {
    return eingepasst(b, h, [122, 122], name, (B, H) => teilchen(B, H, w.index, modus) + kopf + werte(H, B - 20));
  }
  return eingepasst(b, h, [250, 122], name, (B, H) => {
    const links = B - Math.max(w.stoffe.length * SAEULE_MIN, Math.min(B - 112, w.stoffe.length * 62)) - 6;
    const s = (B - 6 - links) / w.stoffe.length;
    const breite = klemme(s * 0.5, 18, 28);
    const [oben, unten] = [28, H - 32];
    // Alle Namen gleich groß, der längste gibt das Maß; Ziffern und Komma laufen schmaler als Text
    const namensgroesse = Math.min(13.5, (s - 4) / (Math.max(...w.stoffe.map((stoff) => stoff.name.length)) * 0.52));
    let bild = teilchen(links - 8, H, w.index, modus) + kopf + werte(H, 88);
    w.stoffe.forEach((stoff, k) => {
      const x = links + s * (k + 0.5);
      const hoch = klemme(stoff.wert / stoff.richtwert, 0.03, 1) * (unten - oben);
      bild += `<rect x="${z(x - breite / 2)}" y="${oben}" width="${z(breite)}" height="${z(unten - oben)}" rx="4" style="fill:${FELD}"/>`
        + `<rect x="${z(x - breite / 2)}" y="${z(unten - hoch)}" width="${z(breite)}" height="${z(hoch)}" rx="4" fill="${wertfarbe("luft", (stoff.wert / stoff.richtwert) * INDEX_AM_RICHTWERT, modus)}"/>`
        + text(x, 21, Math.round(stoff.wert), 14.5, { anker: "middle", dicke: 700, platz: s - 4 })
        + text(x, H - 13, stoff.name, namensgroesse, { anker: "middle", farbe: TEXT_2 });
    });
    return bild;
  }, mitTitel ? 0 : 2);
}
