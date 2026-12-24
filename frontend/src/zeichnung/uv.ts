// UV: klein die Sonne mit so vielen Strahlen, wie der Index hoch ist, breit der Verlauf des Tages mit der Schutzzeit.
import { FELD, FLAECHE, TEXT, TEXT_2, wertfarbe, type Modus } from "./farben";
import { eingepasst, istSchmal, mittig, titel } from "./bausteine";
import { kennung, klemme, kreisPunkt, kurve, text, wertverlauf, z } from "./svg";

export interface Uvwerte {
  uv: number;
  wort: string;
  max: number;
  /** Wert je Stunde des hellen Tags, soweit bekannt. */
  reihe: { uhr: number; uv: number }[];
  /** Rand der Kurve: erste und letzte helle Stunde. */
  von: number;
  bis: number;
  jetzt: number;
  /** "Schutz bis 16 Uhr"; null, wenn keiner nötig ist. */
  schutz: string | null;
  ohneSchutz: string;
}

export const SCHUTZ_AB = 3;
const STRAHLEN = 24;
const VOLL = 12;

function sonne(w: Uvwerte, modus: Modus): string {
  const rund = Math.round(w.uv);
  const voll = Math.round((klemme(w.uv, 0, VOLL) / VOLL) * STRAHLEN);
  let bild = `<g class="z-strahlen" style="transform-origin:61px 50px">`;
  for (let k = 0; k < STRAHLEN; k++) {
    const hell = k < voll;
    const [x1, y1] = kreisPunkt(61, 50, 30, (k * 360) / STRAHLEN);
    const [x2, y2] = kreisPunkt(61, 50, 30 + (hell ? 7 + klemme(w.uv, 0, VOLL) * 0.6 : 5), (k * 360) / STRAHLEN);
    bild += `<path d="M${z(x1)},${z(y1)} L${z(x2)},${z(y2)}" stroke-width="3.8" stroke-linecap="round" style="stroke:${hell ? wertfarbe("uv", (k / STRAHLEN) * VOLL, modus) : FELD}"/>`;
  }
  const schrift = !rund ? TEXT : modus === "nacht" ? "#1a0302" : w.uv >= 8 ? "#ffffff" : "#1b1503";
  return `${bild}</g><circle cx="61" cy="50" r="24" style="fill:${rund ? wertfarbe("uv", w.uv, modus) : FELD}"/>`
    + text(61, 60, rund, 29, { anker: "middle", dicke: 700, farbe: schrift, fest: true })
    + text(61, 114, `UV ${w.wort}`, 15, { anker: "middle", dicke: 600, platz: 114 });
}

function tageslauf(w: Uvwerte, b: number, h: number, mitTitel: boolean, modus: Modus): string {
  const [x0, x1, boden] = [100, b - 14, h - 28];
  const oben = Math.max(3.5, w.max * 1.12);
  const x = (uhr: number) => x0 + ((uhr - w.von) / Math.max(1, w.bis - w.von)) * (x1 - x0);
  const y = (uv: number) => boden - (uv / oben) * (boden - 36);
  const id = kennung();
  const mitte = (h - 122) / 2;
  let bild = (mitTitel ? titel("UV", 60) : "")
    + text(9, 72 + mitte, Math.round(w.uv), 46, { dicke: 700, farbe: wertfarbe("uv", w.uv, modus, true), fest: true })
    + text(10, 93 + mitte, w.wort, 15, { dicke: 600, platz: 84 })
    + `<path d="M${x0},${z(boden)} H${z(x1)}" stroke-width="1.5" style="stroke:${FELD}"/>`;
  const punkte = w.reihe.map((s): [number, number] => [x(s.uhr), y(s.uv)]);
  if (punkte.length > 1) {
    bild += `<defs>${wertverlauf(id, "uv", 0, y(0), VOLL, y(VOLL), modus)}</defs><path d="${kurve(punkte)} V${z(boden)} H${z(punkte[0][0])} Z" fill="url(#${id})" opacity=".55"/><path d="${kurve(punkte)}" fill="none" stroke="url(#${id})" stroke-width="3"/>`;
  }
  if (w.max > SCHUTZ_AB) bild += `<path d="M${x0},${z(y(SCHUTZ_AB))} H${z(x1)}" stroke-width="1.4" stroke-dasharray="3 4" opacity=".6" style="stroke:${TEXT}"/>`;
  if (w.jetzt >= w.von && w.jetzt <= w.bis) bild += `<circle cx="${z(x(w.jetzt))}" cy="${z(y(w.uv))}" r="6" stroke-width="2.5" style="fill:${TEXT};stroke:${FLAECHE}"/>`;
  return bild
    + text(x1, 21, `höchstens ${Math.round(w.max)}`, 14, { anker: "end", farbe: TEXT_2, platz: 110 })
    + text((x0 + x1) / 2, h - 9, w.schutz ?? w.ohneSchutz, 14.5, { anker: "middle", dicke: w.schutz ? 600 : 500, farbe: w.schutz ? TEXT : TEXT_2, platz: x1 - x0 });
}

export function zeichneUv(w: Uvwerte, b: number, h: number, modus: Modus, mitTitel = true): string {
  const name = `UV ${Math.round(w.uv)}, ${w.wort}`;
  if (istSchmal(b, h)) return eingepasst(b, h, [122, 122], name, (B, H) => mittig(B, H, sonne(w, modus)));
  return eingepasst(b, h, [250, 122], name, (B, H) => tageslauf(w, B, H, mitTitel, modus), mitTitel ? 0 : 5);
}

