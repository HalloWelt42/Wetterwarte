// Sonne und Mond als Kacheln: der Bogen über dem Horizont und die Mondscheibe vor Sternen.
import { bildfarbe, mische, schriftAufBild, type Modus } from "./farben";
import { eingepasst, flaeche, istSchmal, mittig } from "./bausteine";
import { sonne, sterne } from "./himmel";
import { mondbild } from "./mond";
import { freifeld, glatt, kennung, kurve, text, verlauf, z, type Freifeld } from "./svg";

export interface Sonnenwerte {
  /** Stunden seit Mitternacht am Ort, mit Bruchteil. */
  auf: number;
  unter: number;
  jetzt: number;
  aufUhr: string;
  unterUhr: string;
  naechstes: { name: string; uhr: string; in: string } | null;
  laenge: string;
}

export interface Mondwerte {
  /** 0 Neumond, 0,5 Vollmond, gegen 1 wieder Neumond. */
  phase: number;
  prozent: number;
  name: string;
  kurz: string;
  voll: string;
  neu: string;
}

const HOECHSTER = 1.65; // so hoch steht der Bogen am längsten Tag

function sonnenbild(w: Sonnenwerte, b: number, h: number, boden: number, r: number, modus: Modus): string {
  const mitte = (w.auf + w.unter) / 2;
  const kreis = (t: number) => Math.cos(((t - mitte) / 24) * 2 * Math.PI);
  const hoehe = (t: number) => kreis(t) - kreis(w.auf);
  const x = (t: number) => (t / 24) * b;
  const y = (t: number) => boden - (hoehe(t) * (boden - r - 6)) / HOECHSTER;
  const stand = hoehe(w.jetzt) * 45;
  const tag = glatt(stand, -6, 8);
  const abend = tag * (1 - glatt(stand, 4, 22));
  const [id, ueberBoden] = [kennung(), kennung()];
  const oben = mische(mische("#050b1d", "#2f7fd6", tag), "#4a5f9c", abend * 0.7);
  const unten = mische(mische("#1a2f55", "#a5d2f5", tag), "#ffab5e", abend * 0.9);
  const punkte = Array.from({ length: 49 }, (_, k): [number, number] => [x(k / 2), y(k / 2)]);
  return `<defs>${verlauf(id, bildfarbe(oben, modus), bildfarbe(unten, modus))}<clipPath id="${ueberBoden}"><rect width="${z(b)}" height="${z(boden)}"/></clipPath></defs>${flaeche(b, h, `url(#${id})`)}`
    + (tag < 0.4 ? sterne(b, boden, Math.round(b / 6), modus) : "")
    + `<path d="${kurve(punkte)}" fill="none" stroke="${bildfarbe("#ffffff", modus)}" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".75" clip-path="url(#${ueberBoden})"/>`
    + sonne(x(w.jetzt), y(w.jetzt), r, abend, modus)
    + `<rect y="${z(boden)}" width="${z(b)}" height="${z(h - boden)}" fill="${bildfarbe(mische("#0b1420", "#24402f", tag * 0.8), modus)}" opacity=".93"/><path d="M0,${z(boden)} H${z(b)}" stroke="${bildfarbe("#ffffff", modus)}" stroke-width="1.4" opacity=".45"/>`;
}

export function zeichneSonne(w: Sonnenwerte, b: number, h: number, modus: Modus): string {
  const farbe = schriftAufBild(modus);
  const n = w.naechstes;
  const name = n ? `${n.name} ${n.uhr}` : `Sonne ${w.aufUhr} bis ${w.unterUhr}`;
  if (istSchmal(b, h)) {
    return eingepasst(b, h, [122, 122], name, (B, H) => sonnenbild(w, B, H, H - 56, 9, modus)
      + text(10, H - 35, n?.name ?? "Untergang", 14.5, { farbe, platz: B - 20 })
      + text(9, H - 10, n?.uhr ?? w.unterUhr, 25, { farbe, dicke: 700, fest: true, platz: B - 18 }));
  }
  return eingepasst(b, h, [250, 122], name, (B, H) => {
    const y = H - 17;
    const lang = B >= 330 && n;
    return sonnenbild(w, B, H, H - 40, 10.5, modus)
      + text(B * 0.04, y, `↑ ${w.aufUhr}`, 17, { farbe, dicke: 700, platz: 74 })
      + text(B * 0.96, y, `${w.unterUhr} ↓`, 17, { farbe, dicke: 700, anker: "end", platz: 74 })
      + text(B / 2, y, lang ? `${n.name} in ${n.in}` : w.laenge, 15, { farbe, anker: "middle", platz: B * 0.92 - 156 })
      + (lang ? text(12, 24, `Tag ${w.laenge}`, 14.5, { farbe, platz: 110 }) : "");
  });
}

export function zeichneMond(w: Mondwerte, b: number, h: number, modus: Modus): string {
  const farbe = schriftAufBild(modus);
  const id = kennung();
  const nacht = (B: number, H: number, frei: Freifeld[]) => `<defs>${verlauf(id, bildfarbe("#060b1c", modus), bildfarbe("#152443", modus))}</defs>${flaeche(B, H, `url(#${id})`)}${sterne(B, H * 1.4, Math.round(B / 5), modus, frei)}`;
  if (istSchmal(b, h)) {
    return eingepasst(b, h, [122, 122], w.name, (B, H) => nacht(B, H, [freifeld(B / 2, (H - 122) / 2 + 111, w.kurz, 16, "middle")]) + mittig(B, H, mondbild(61, 48, 36, w.phase, modus) + text(61, 111, w.kurz, 16, { farbe, dicke: 600, anker: "middle", platz: 112 })));
  }
  return eingepasst(b, h, [250, 122], w.name, (B, H) => {
    const links = (B - 250) / 2;
    const zeilen = text(110, 34, w.kurz, 19, { farbe, dicke: 700, platz: 134 })
      + text(110, 56, `${w.prozent} % beleuchtet`, 14.5, { farbe, platz: 134 })
      + text(110, 87, w.voll, 14, { farbe, platz: 134 })
      + text(110, 107, w.neu, 14, { farbe, platz: 134 });
    return nacht(B, H, [[links + 104, (H - 122) / 2 + 14, 144, 100]]) + `<g transform="translate(${z(links)} ${z((H - 122) / 2)})">${mondbild(55, 61, 43, w.phase, modus)}${zeilen}</g>`;
  });
}
