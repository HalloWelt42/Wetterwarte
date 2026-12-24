// Pollen: jede Pflanze in der Farbe ihrer Belastung, umgeben von so vielen Körnern, wie sie stark ist.
import { bildfarbe, FELD, MARKIERT, TEXT, TEXT_2, TEXT_3, wertfarbe, type Modus } from "./farben";
import { eingepasst, istSchmal } from "./bausteine";
import { PFLANZEN } from "./pflanzen";
import { klemme, text, z, zeichnung, zeile, zufall } from "./svg";

export interface Pollenwert {
  schluessel: string;
  name: string;
  /** 0 bis 3 in halben Schritten, unter 0 heißt unbekannt. */
  stufe: number;
  wort: string;
  /** Stufe am Tag danach; null, wenn unbekannt. */
  danach: number | null;
  /** Eigene Allergie: steht vorn und ist hinterlegt. */
  allergie: boolean;
}

const FELD_B = 86;
const FELD_H = 118;
const KLEINSTER = 0.8;
const GROESSTER = 1.35;
const ZEILE_MIN = 44;
const LEER_AB = 0.5;

function koerner(x: number, y: number, breite: number, hoehe: number, stufe: number, farbe: string, saat: number): string {
  const q = zufall(saat);
  const punkte = Array.from({ length: Math.round(Math.max(0, stufe) * 7) }, () => `<circle cx="${z(x + q() * breite)}" cy="${z(y + q() * hoehe)}" r="${z(1.1 + q() * 1.3)}" opacity="${z(0.5 + q() * 0.5, 2)}"/>`);
  return `<g class="z-schwirr" style="fill:${farbe}">${punkte.join("")}</g>`;
}

const blattfarbe = (stufe: number, modus: Modus): string => (stufe < LEER_AB ? FELD : wertfarbe("pollen", stufe, modus));

function pflanze(schluessel: string, stufe: number, x: number, y: number, k: number, modus: Modus): string {
  // Ohne Belastung steht die Pflanze als blasser Umriss da
  const stiel = stufe < LEER_AB ? TEXT_3 : bildfarbe(modus === "hell" ? "#5b7a4d" : "#4f6f45", modus);
  const bild = (PFLANZEN[schluessel] ?? PFLANZEN.graeser)("var(--blatt)", "var(--stiel)");
  return `<g transform="translate(${z(x)} ${z(y)}) scale(${z(k, 2)})" style="--blatt:${blattfarbe(stufe, modus)};--stiel:${stiel}"${stufe < LEER_AB ? ' opacity=".8"' : ""}>${bild}</g>`;
}

const wortfarbe = (stufe: number, modus: Modus): string => (stufe < LEER_AB ? TEXT_3 : wertfarbe("pollen", stufe, modus, true));

function einzeln(p: Pollenwert, keine: boolean, modus: Modus): string {
  const stufe = keine ? 0 : p.stufe;
  return koerner(4, 4, 114, 60, stufe * 1.4, blattfarbe(stufe, modus), 3)
    + pflanze(p.schluessel, stufe, 34, 4, 1.25, modus)
    + text(61, 84, keine ? "Pollen" : p.name, 18, { anker: "middle", dicke: 700, platz: 112 })
    + text(61, 106, p.wort, 16, { anker: "middle", dicke: 600, farbe: keine ? TEXT_2 : wortfarbe(stufe, modus), platz: 112 });
}

function kachel(p: Pollenwert, x: number, y: number, b: number, h: number, danach: string, saat: number, modus: Modus): string {
  const mitte = x + b / 2;
  const oben = y + (h - 116) / 2;
  const grund = p.allergie ? `<rect x="${z(x + 2)}" y="${z(y + 2)}" width="${z(b - 4)}" height="${z(h - 4)}" rx="6" style="fill:${MARKIERT}"/>` : "";
  let bild = grund + koerner(mitte - 32, oben + 2, 64, 52, p.stufe, blattfarbe(p.stufe, modus), saat)
    + pflanze(p.schluessel, p.stufe, mitte - 22, oben + 6, 1, modus)
    + text(mitte, oben + 73, p.name, 16, { anker: "middle", dicke: 700, farbe: p.stufe < LEER_AB ? TEXT_2 : TEXT, platz: b - 6 })
    + text(mitte, oben + 91, p.wort, 14.5, { anker: "middle", dicke: 600, farbe: wortfarbe(p.stufe, modus), platz: b - 6 });
  if (p.danach !== null && p.stufe >= 0 && p.danach !== p.stufe) {
    const mehr = p.danach > p.stufe;
    bild += zeile(mitte - 4, oben + 108, [[danach, 13, { farbe: TEXT_2, platz: b - 24 }]], "middle")
      + text(mitte + danach.length * 3.4 + 6, oben + 108, mehr ? "\uf062" : "\uf063", 11, { klasse: "z-zeichen", dicke: 900, fest: true });
  }
  return bild;
}

function zeilen(liste: Pollenwert[], b: number, h: number, modus: Modus): string {
  const anzahl = Math.min(liste.length, Math.floor((h - 6) / ZEILE_MIN));
  const hoehe = (h - 6) / anzahl;
  return liste.slice(0, anzahl).map((p, i) => {
    const y = 3 + i * hoehe;
    const mitte = y + hoehe / 2;
    const grund = p.allergie ? `<rect x="3" y="${z(y + 1)}" width="${z(b - 6)}" height="${z(hoehe - 2)}" rx="6" style="fill:${MARKIERT}"/>` : "";
    return grund + pflanze(p.schluessel, p.stufe, 5, mitte - 17, 0.76, modus)
      + text(43, mitte - 2, p.name, 15, { dicke: 700, farbe: p.stufe < LEER_AB ? TEXT_2 : TEXT, platz: b - 47 })
      + text(43, mitte + 15, p.wort, 13.5, { dicke: 600, farbe: wortfarbe(p.stufe, modus), platz: b - 47 });
  }).join("");
}

/** Spalten und Zeilen so groß wie möglich; passen nicht alle hin, fällt das Unwichtigste am Ende weg. */
function raster(anzahl: number, b: number, h: number): { spalten: number; reihen: number; k: number } {
  let bestes = { spalten: Math.max(1, Math.floor(b / (FELD_B * KLEINSTER))), reihen: Math.max(1, Math.floor(h / (FELD_H * KLEINSTER))), k: KLEINSTER };
  for (let k = GROESSTER; k >= KLEINSTER; k -= 0.05) {
    const spalten = Math.min(anzahl, Math.floor(b / (FELD_B * k)));
    const reihen = Math.floor(h / (FELD_H * k));
    if (spalten * reihen >= anzahl) return { spalten: Math.ceil(anzahl / Math.min(reihen, anzahl)), reihen: Math.min(reihen, anzahl), k };
  }
  bestes = { ...bestes, spalten: Math.min(bestes.spalten, anzahl) };
  return { ...bestes, k: klemme(Math.min(b / (bestes.spalten * FELD_B), h / (bestes.reihen * FELD_H)), KLEINSTER, GROESSTER) };
}

/** liste: das Wichtigste zuerst. danach: Name des Tags, mit dem verglichen wird ("morgen"). */
export function zeichnePollen(liste: Pollenwert[], danach: string, b: number, h: number, modus: Modus): string {
  const erste = liste[0];
  if (!erste) return zeichnung(b, h, "", "Keine Pollendaten");
  const keine = liste.every((p) => p.stufe < LEER_AB);
  const name = `Pollen: ${keine ? "keine" : `${erste.name} ${erste.wort}`}`;
  if (istSchmal(b, h) && h < 180) return eingepasst(b, h, [122, 122], name, (B, H) => `<g transform="translate(${z((B - 122) / 2)} ${z((H - 122) / 2)})">${einzeln(erste, keine, modus)}</g>`);
  if (b < 170) return zeichnung(b, h, zeilen(liste, b, h, modus), name);
  const { spalten, reihen, k } = raster(liste.length, b, h);
  const [breite, hoehe] = [b / k / spalten, h / k / reihen];
  const felder = liste.slice(0, spalten * reihen).map((p, i) => kachel(p, (i % spalten) * breite, Math.floor(i / spalten) * hoehe, breite, hoehe, danach, i + 2, modus));
  return zeichnung(b, h, `<g transform="scale(${z(k, 3)})">${felder.join("")}</g>`, name);
}
