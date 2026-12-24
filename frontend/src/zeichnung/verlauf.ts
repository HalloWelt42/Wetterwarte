// Verläufe über Stunden: eine Linie in Wertfarben (Temperatur, Feuchte, Druck) und der Wind mit seinen Böen.
import { FELD, FLAECHE, TEXT, TEXT_2, wertfarbe, windfarbe, type Farbreihe, type Modus } from "./farben";
import { eingepasst, titel } from "./bausteine";
import { kennung, klemme, kurve, text, wertverlauf, z, zeile, zeichnung } from "./svg";

export interface Verlaufwerte {
  name: string;
  /** Stunde am Ort ("18") und Wert. */
  reihe: { uhr: string; wert: number }[];
  /** Lage der laufenden Stunde. */
  jetzt: number;
  /** Farbreihe des Werts; null zeichnet in Schriftfarbe. */
  farbe: Farbreihe | null;
  einheit: string;
  /** So viel liegt mindestens zwischen unten und oben, damit kleine Schwankungen klein aussehen. */
  mindestspanne: number;
}

export interface Windstunde {
  uhr: string;
  wind: number;
  boe: number;
  grad: number;
}

type Punkt = [number, number];
interface Rahmen {
  x0: number;
  x1: number;
  oben: number;
  unten: number;
}

const JE_BESCHRIFTUNG = 40;

/** Stelle in der Reihe zu einem Anteil der Breite, für den Zeiger. */
export const stelleBei = (anteil: number, b: number, anzahl: number, links = 12, rechts = 12): number =>
  klemme(Math.round(((anteil * b - links) / (b - links - rechts)) * (anzahl - 1)), 0, anzahl - 1);

/** Schrittweite der Stundenmarken: 3, 6 oder 12, je nach Platz. */
const stundenschritt = (jeStunde: number): number => [2, 3, 6].find((s) => s * jeStunde >= JE_BESCHRIFTUNG) ?? 12;

function stundenmarken(uhren: string[], r: Rahmen, y: number, schritt: number): string {
  const x = (i: number) => r.x0 + ((r.x1 - r.x0) * i) / Math.max(1, uhren.length - 1);
  return uhren.map((u, i) => (Number(u) % schritt === 0 ? text(klemme(x(i), r.x0 + 7, r.x1 - 7), y, u, 14.5, { anker: "middle", farbe: TEXT_2, platz: 24 }) : "")).join("");
}

/** Linie mit Fläche, Tiefst- und Höchstwert und einem Punkt auf der laufenden oder gewählten Stunde. */
export function linienbild(w: Verlaufwerte, r: Rahmen, modus: Modus, marke: number | null = null): string {
  const werte = w.reihe.map((s) => s.wert);
  if (werte.length < 2) return text((r.x0 + r.x1) / 2, (r.oben + r.unten) / 2, "kein Verlauf", 14, { anker: "middle", farbe: TEXT_2 });
  const [tief, hoch] = [Math.min(...werte), Math.max(...werte)];
  const zugabe = Math.max(0, w.mindestspanne - (hoch - tief)) / 2;
  const [mi, ma] = [tief - zugabe, hoch + zugabe];
  const [oben, unten] = [r.oben + 20, r.unten - 4];
  const x = (i: number) => r.x0 + ((r.x1 - r.x0) * i) / (werte.length - 1);
  const y = (v: number) => unten - ((v - mi) / (ma - mi || 1)) * (unten - oben);
  const id = kennung();
  const punkte = werte.map((v, i): Punkt => [x(i), y(v)]);
  const strich = w.farbe ? `url(#${id})` : TEXT_2;
  const an = klemme(marke ?? w.jetzt, 0, werte.length - 1);
  const zahl = (v: number) => `${Math.round(v) || 0}${w.einheit}`;
  const farbe = (v: number) => (w.farbe ? wertfarbe(w.farbe, v, modus, true) : TEXT);
  // Höchst- und Tiefstwert stehen an ihrer Stelle; die gewählte Stunde ersetzt sie
  const schild = (i: number, drunter: boolean) => text(klemme(x(i), r.x0 + 15, r.x1 - 15), y(werte[i]) + (drunter ? 18 : -9), zahl(werte[i]), 15, { anker: "middle", dicke: 700, farbe: farbe(werte[i]), klasse: "z-rand", platz: 46 });
  // Dicht neben dem Punkt der laufenden Stunde hätte ein Schild keinen Platz
  const frei = (i: number) => i === an || Math.abs(x(i) - x(an)) > 26;
  const extrem = (i: number, drunter: boolean) => (frei(i) ? schild(i, drunter) : "");
  // Im Tal steht der Tiefstwert unter der Linie; darüber liefe sie links und rechts durch die Zahl
  const mitTief = r.unten - r.oben > 62 && y(tief) + 18 < r.unten + 2;
  const schilder = marke !== null ? schild(an, false) : hoch - tief < 0.5 ? "" : extrem(werte.indexOf(hoch), false) + (mitTief ? extrem(werte.indexOf(tief), true) : "");
  return (w.farbe ? `<defs>${wertverlauf(id, w.farbe, mi, y(mi), ma, y(ma), modus)}</defs>` : "")
    + `<path d="${kurve(punkte)} V${z(r.unten)} H${z(r.x0)} Z" opacity=".22" style="fill:${strich}"/><path d="${kurve(punkte)}" fill="none" stroke-width="3" stroke-linecap="round" style="stroke:${strich}"/>`
    + `<path d="M${z(x(an))},${z(y(werte[an]))} V${z(r.unten)}" stroke-width="1.4" opacity=".45" style="stroke:${TEXT}"/>`
    + schilder
    + `<circle cx="${z(x(an))}" cy="${z(y(werte[an]))}" r="5" stroke-width="2" style="fill:${TEXT};stroke:${FLAECHE}"/>`;
}

/** Verlauf mit Stundenachse in einem Rahmen; Platz für Achse ist schon abgezogen. */
export function verlaufsfeld(w: Verlaufwerte, x0: number, x1: number, oben: number, h: number, modus: Modus, marke: number | null = null): string {
  const r = { x0, x1, oben, unten: h - 26 };
  const jeStunde = (x1 - x0) / Math.max(1, w.reihe.length - 1);
  return linienbild(w, r, modus, marke) + stundenmarken(w.reihe.map((s) => s.uhr), r, h - 9, stundenschritt(jeStunde));
}

/** Verlauf über die ganze Kachel. */
export function zeichneVerlauf(w: Verlaufwerte, b: number, h: number, modus: Modus, marke: number | null = null): string {
  return zeichnung(b, h, verlaufsfeld(w, 12, b - 12, 4, h, modus, marke), w.name);
}

const pfeil = (x: number, y: number, s: Windstunde, modus: Modus): string =>
  `<g transform="translate(${z(x)} ${z(y)}) rotate(${z(s.grad + 180)}) scale(${z(0.7 + klemme(s.wind / 60, 0, 1) * 0.45, 2)})"><path d="M0,-10 L7,7 L0,3 L-7,7 Z" fill="${windfarbe(s.wind, modus)}"/></g>`;

/** Wind als Fläche, Böen als helles Band darüber, darunter Pfeile in Windrichtung. */
export function zeichneWindverlauf(reihe: Windstunde[], b: number, h: number, modus: Modus, marke: number | null = null): string {
  const jetzt = reihe[klemme(marke ?? 0, 0, reihe.length - 1)];
  if (!jetzt || reihe.length < 2) return zeichnung(b, h, titel("Wind", b - 20), "Kein Windverlauf");
  const spitze = reihe.reduce((a, s) => (s.boe > a.boe ? s : a));
  const wert = (v: number): [string, number, object] => [String(Math.round(v)), 17, { dicke: 700, farbe: windfarbe(v, modus, true), fest: true }];
  const name = `Wind ${Math.round(jetzt.wind)}, Böen ${Math.round(jetzt.boe)} km/h, Spitze ${Math.round(spitze.boe)} um ${spitze.uhr} Uhr`;

  const kurven = (r: Rahmen, an: number): string => {
    const oberste = Math.max(40, Math.ceil(spitze.boe / 20) * 20);
    const x = (i: number) => r.x0 + ((r.x1 - r.x0) * i) / (reihe.length - 1);
    const y = (v: number) => r.unten - ((r.unten - r.oben) * v) / oberste;
    const id = kennung();
    const boe = reihe.map((s, i): Punkt => [x(i), y(s.boe)]);
    const wind = reihe.map((s, i): Punkt => [x(i), y(s.wind)]);
    let bild = `<defs>${wertverlauf(id, "wind", 0, y(0), 120, y(120), modus)}</defs>`;
    let zahlen = "";
    if (r.unten - r.oben > 90 && r.x0 > 0) {
      const schritt = oberste > 80 ? 40 : 20;
      for (let v = schritt; v < oberste; v += schritt) {
        bild += `<path d="M${z(r.x0)},${z(y(v))} H${z(r.x1)}" stroke-width="1.2" style="stroke:${FELD}"/>`;
        zahlen += text(r.x1, y(v) - 4, v, 13, { anker: "end", farbe: TEXT_2, klasse: "z-rand", platz: 30 });
      }
    }
    return bild + `<path d="${kurve(boe)} L${z(r.x1)},${r.unten} L${z(r.x0)},${r.unten} Z" fill="url(#${id})" opacity=".35"/><path d="${kurve(wind)} L${z(r.x1)},${r.unten} L${z(r.x0)},${r.unten} Z" fill="url(#${id})" opacity=".85"/><path d="${kurve(boe)}" fill="none" stroke="url(#${id})" stroke-width="2.6"/>`
      + `<path d="M${z(x(an))},${z(r.oben - 4)} V${r.unten}" stroke-width="1.6" opacity=".7" style="stroke:${TEXT}"/><circle cx="${z(x(an))}" cy="${z(y(reihe[an].wind))}" r="4.5" style="fill:${TEXT}"/>${zahlen}`;
  };
  const an = klemme(marke ?? 0, 0, reihe.length - 1);

  if (b < 200) {
    return eingepasst(b, h, [122, 122], name, (B, H) => titel("Böen", 90)
      + zeile(9, 56, [[String(Math.round(jetzt.boe)), 34, { dicke: 700, farbe: windfarbe(jetzt.boe, modus, true), fest: true }], ["km/h", 14.5, { farbe: TEXT_2, platz: 40 }]])
      + kurven({ x0: 0, x1: B, oben: 68, unten: H }, an));
  }
  return eingepasst(b, h, [240, 122], name, (B, H) => {
    const r = { x0: 12, x1: B - 12, oben: 40, unten: H - (H >= 170 ? 54 : 34) };
    const schritt = stundenschritt((r.x1 - r.x0) / (reihe.length - 1));
    const x = (i: number) => r.x0 + ((r.x1 - r.x0) * i) / (reihe.length - 1);
    const kopf = marke === null ? "Wind" : `${jetzt.uhr} Uhr`;
    const breit = B >= 330;
    let bild = titel(kopf, 60) + zeile(breit ? 66 : B - 12, 21, [wert(jetzt.wind), ["Böen", 14, { farbe: TEXT_2 }], wert(jetzt.boe), ...(breit ? [["km/h", 14, { farbe: TEXT_2 }] as [string, number, object]] : [])], breit ? undefined : "end");
    if (breit && marke === null) bild += text(B - 12, 21, `Spitze ${Math.round(spitze.boe)} um ${spitze.uhr} Uhr`, 14, { anker: "end", farbe: TEXT_2, platz: B - 236 });
    bild += kurven(r, an);
    if (H >= 170) reihe.forEach((s, i) => { if (Number(s.uhr) % schritt === 0) bild += pfeil(klemme(x(i), 22, B - 22), H - 38, s, modus); });
    return bild + stundenmarken(reihe.map((s) => s.uhr), r, H - 9, schritt);
  });
}
