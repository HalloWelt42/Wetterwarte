// Zwölf Monate nebeneinander: Klimadiagramm (Regen als Säulen, Temperatur als Linie) und die aufgezeichneten
// Monatswerte eines Jahres (Linie mit Spanne oder Säulen).
import { bildfarbe, FELD, FLAECHE, MARKIERT, TEXT, TEXT_2, TEXT_3, wertfarbe, type Farbreihe, type Modus } from "./farben";
import { kennung, klemme, kurve, text, wertverlauf, z, zeichnung } from "./svg";

export interface Monatswert {
  name: string;
  /** null: für diesen Monat gibt es nichts. */
  wert: number | null;
  unten?: number | null;
  oben?: number | null;
}

export interface Jahreswerte {
  name: string;
  monate: Monatswert[];
  /** Laufender Monat (1 bis 12), 0 ohne. */
  jetzt: number;
  farbe: Farbreihe | string;
  einheit: string;
  stellen: number;
  art: "linie" | "saeulen";
}

export interface Klimadiagramm {
  temp: Monatswert[];
  regen: Monatswert[];
  jetzt: number;
}

const LINKS = 40;
const BREIT_AB = 280; // darunter steht oben nur das Wichtigste
const NEBENEINANDER_AB = 170; // darunter passen Temperatur und Regen nicht in eine Zeile
const RECHTS = 12;
const FARBREIHEN: string[] = ["wind", "temp", "luft", "feuchte", "regen"];

const zahl = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace(/^-(0(,0+)?)$/, "$1");

/** Monat unter dem Zeiger (0 bis 11). */
export const monatBei = (anteil: number, b: number, rechts = RECHTS): number => klemme(Math.floor(((anteil * b - LINKS) / (b - LINKS - rechts)) * 12), 0, 11);

const JE_ACHSENZAHL = 20; // so viel Höhe braucht eine Zahl

/** Runde Achsenschritte, höchstens fünf. */
function achse(von: number, bis: number): number[] {
  const spanne = bis - von || 1;
  const schritt = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => spanne / s <= 5) ?? 1000;
  const erste = Math.floor(von / schritt);
  const letzte = Math.ceil(bis / schritt);
  return Array.from({ length: letzte - erste + 1 }, (_, i) => (erste + i) * schritt);
}

interface Rahmen {
  x: (monat: number) => number;
  s: number;
  oben: number;
  unten: number;
  x1: number;
}

function rahmen(b: number, h: number, oben: number, rechts = RECHTS): Rahmen {
  const s = (b - LINKS - rechts) / 12;
  return { s, x: (i) => LINKS + s * (i + 0.5), oben, unten: h - 28, x1: b - rechts };
}

/** Ab hier reicht der Platz für den kurzen Monatsnamen, für jeden Anfangsbuchstaben; darunter steht jeder zweite. */
const NAME_AB = 27;
const BUCHSTABE_AB = 11;

function monatsnamen(monate: Monatswert[], jetzt: number, h: number, r: Rahmen): string {
  // Beim Ausdünnen bleibt der laufende Monat stehen
  const steht = (i: number) => r.s >= BUCHSTABE_AB || (i + 1 - jetzt) % 2 === 0;
  return monate.map((m, i) => (steht(i) ? text(r.x(i), h - 9, r.s >= NAME_AB ? m.name : m.name[0], 13.5, { anker: "middle", farbe: i + 1 === jetzt ? TEXT : TEXT_2, dicke: i + 1 === jetzt ? 700 : 500, platz: r.s * (r.s >= BUCHSTABE_AB ? 1 : 2) }) : "")).join("");
}

const markiert = (i: number, h: number, r: Rahmen): string => `<rect x="${z(r.x(i) - r.s / 2)}" y="${r.oben - 8}" width="${z(r.s)}" height="${z(h - r.oben + 5)}" rx="6" style="fill:${MARKIERT}"/>`;

/** In flachen Bildern steht nur jede zweite, dritte ... Linie da, die unterste immer. */
const raster = (stufen: number[], y: (v: number) => number, r: Rahmen, einheit = ""): string =>
  stufen.filter((_, i) => i % Math.ceil((JE_ACHSENZAHL * (stufen.length - 1)) / (r.unten - r.oben)) === 0).map((v) => `<path d="M${LINKS},${z(y(v))} H${z(r.x1)}" stroke-width="1.2" style="stroke:${FELD}"/>${text(LINKS - 6, y(v) + 5, `${v}${einheit}`, 13, { anker: "end", farbe: TEXT_3, platz: LINKS - 8 })}`).join("");

function stuecke(monate: Monatswert[], belegt: (m: Monatswert) => boolean): number[][] {
  const aus: number[][] = [];
  monate.forEach((m, i) => {
    if (!belegt(m)) return;
    const letztes = aus[aus.length - 1];
    if (letztes && letztes[letztes.length - 1] === i - 1) letztes.push(i);
    else aus.push([i]);
  });
  return aus;
}

/** Aufgezeichnete Monatswerte. marke: Monat (0 bis 11) unter dem Zeiger, sein Wert steht oben. */
export function zeichneJahr(w: Jahreswerte, b: number, h: number, modus: Modus, marke: number | null = null): string {
  const r = rahmen(b, h, 38);
  const mitWert = w.monate.filter((m) => m.wert !== null);
  if (!mitWert.length) return zeichnung(b, h, "", `${w.name}: keine Werte`);
  const saeulen = w.art === "saeulen";
  const alle = mitWert.flatMap((m) => [m.wert!, m.unten ?? m.wert!, m.oben ?? m.wert!]);
  const stufen = achse(saeulen ? 0 : Math.min(...alle), Math.max(...alle, saeulen ? 1 : -Infinity));
  const [mi, ma] = [stufen[0], stufen[stufen.length - 1]];
  const y = (v: number) => r.unten - ((v - mi) / (ma - mi || 1)) * (r.unten - r.oben);
  const id = kennung();
  const eigene = FARBREIHEN.includes(w.farbe);
  const farbe = eigene ? `url(#${id})` : bildfarbe(w.farbe, modus);
  const punktfarbe = (v: number) => (eigene ? wertfarbe(w.farbe as Farbreihe, v, modus) : bildfarbe(w.farbe, modus));

  const an = marke ?? (w.jetzt && w.monate[w.jetzt - 1]?.wert !== null ? w.jetzt - 1 : w.monate.findLastIndex((m) => m.wert !== null));
  const m = w.monate[an];
  const mit = (v: number) => `${zahl(v, w.stellen)}${w.einheit}`;
  const spanne = b >= BREIT_AB && m.wert !== null && m.unten != null && m.oben != null ? `${mit(m.unten)} bis ${mit(m.oben)}` : "";
  const kopf = text(10, 21, m.name, 14.5, { dicke: 600, farbe: TEXT_2, platz: 40 }) + text(46, 21, m.wert === null ? "keine Werte" : mit(m.wert), 17, { dicke: 700, platz: 110 }) + text(b - 12, 21, spanne, 14, { anker: "end", farbe: TEXT_2, platz: b - 170 });

  let bild = `${eigene ? `<defs>${wertverlauf(id, w.farbe as Farbreihe, mi, y(mi), ma, y(ma), modus)}</defs>` : ""}${kopf}${markiert(an, h, r)}${raster(stufen, y, r)}`;
  if (saeulen) {
    w.monate.forEach((e, i) => {
      if (e.wert !== null) bild += `<rect x="${z(r.x(i) - r.s * 0.32)}" y="${z(Math.min(y(e.wert), r.unten - 2))}" width="${z(r.s * 0.64)}" height="${z(Math.max(2, r.unten - y(e.wert)))}" rx="3" fill="${farbe}"/>`;
    });
  } else {
    for (const s of stuecke(w.monate, (e) => e.unten != null && e.oben != null)) {
      // Einzelne Monate als schmale Säule, sonst ein Band
      if (s.length === 1) bild += `<rect x="${z(r.x(s[0]) - 4)}" y="${z(y(w.monate[s[0]].oben!))}" width="8" height="${z(y(w.monate[s[0]].unten!) - y(w.monate[s[0]].oben!))}" rx="4" fill="${farbe}" opacity=".25"/>`;
      else bild += `<path d="${kurve(s.map((i) => [r.x(i), y(w.monate[i].oben!)]))} L${kurve([...s].reverse().map((i) => [r.x(i), y(w.monate[i].unten!)])).slice(1)} Z" fill="${farbe}" opacity=".25"/>`;
    }
    for (const s of stuecke(w.monate, (e) => e.wert !== null)) if (s.length > 1) bild += `<path d="${kurve(s.map((i) => [r.x(i), y(w.monate[i].wert!)]))}" fill="none" stroke-width="3" stroke-linecap="round" stroke="${farbe}"/>`;
    w.monate.forEach((e, i) => {
      if (e.wert !== null) bild += `<circle cx="${z(r.x(i))}" cy="${z(y(e.wert))}" r="${i === an ? 6 : 4}" stroke-width="2" fill="${punktfarbe(e.wert)}" style="stroke:${FLAECHE}"/>`;
    });
  }
  return zeichnung(b, h, bild + monatsnamen(w.monate, w.jetzt, h, r), `${w.name}, ${m.name} ${m.wert === null ? "ohne Werte" : mit(m.wert)}`);
}

/** Übliche Temperatur und üblicher Regen je Monat. */
export function zeichneKlimadiagramm(w: Klimadiagramm, b: number, h: number, modus: Modus, marke: number | null = null): string {
  // Schmal steht der Regen unter der Temperatur statt daneben
  const schmal = b < NEBENEINANDER_AB;
  const r = rahmen(b, h, schmal ? 57 : 38);
  const temps = w.temp.flatMap((m) => (m.wert === null ? [] : [m.wert]));
  if (!temps.length) return zeichnung(b, h, "", "Keine Klimadaten");
  const stufen = achse(Math.min(0, ...temps), Math.max(...temps));
  const [mi, ma] = [stufen[0], stufen[stufen.length - 1]];
  const y = (v: number) => r.unten - ((v - mi) / (ma - mi || 1)) * (r.unten - r.oben);
  const nass = Math.max(40, ...w.regen.map((m) => m.wert ?? 0));
  const id = kennung();
  const an = marke ?? (w.jetzt ? w.jetzt - 1 : 0);
  const [t, mm] = [w.temp[an].wert, w.regen[an].wert];
  const kopf = text(10, 21, w.temp[an].name, 14.5, { dicke: 600, farbe: TEXT_2, platz: 40 })
    + text(46, 21, t === null ? "-" : `${zahl(t, 1)}°`, 17, { dicke: 700, farbe: t === null ? TEXT : wertfarbe("temp", t, modus, true), platz: 60 })
    + text(schmal ? 46 : b - 12, schmal ? 40 : 21, mm === null ? "" : `${Math.round(mm)} mm${b >= BREIT_AB ? " Regen" : ""}`, 15, { anker: schmal ? undefined : "end", dicke: 700, farbe: wertfarbe("regen", 1, modus, true), platz: schmal ? b - 52 : b - 116 });
  let bild = `<defs>${wertverlauf(id, "temp", mi, y(mi), ma, y(ma), modus)}</defs>${kopf}${markiert(an, h, r)}${raster(stufen, y, r, "°")}`;
  // Regen füllt höchstens gut die halbe Höhe, damit die Linie frei bleibt
  w.regen.forEach((m, i) => {
    const hoehe = ((m.wert ?? 0) / nass) * (r.unten - r.oben) * 0.55;
    if (hoehe > 0) bild += `<rect x="${z(r.x(i) - r.s * 0.32)}" y="${z(r.unten - hoehe)}" width="${z(r.s * 0.64)}" height="${z(hoehe)}" rx="3" fill="${wertfarbe("regen", 1, modus)}" opacity="${i === an ? 0.8 : 0.45}"/>`;
  });
  for (const s of stuecke(w.temp, (e) => e.wert !== null)) bild += `<path d="${kurve(s.map((i) => [r.x(i), y(w.temp[i].wert!)]))}" fill="none" stroke-width="3" stroke-linecap="round" stroke="url(#${id})"/>`;
  w.temp.forEach((m, i) => {
    if (m.wert !== null) bild += `<circle cx="${z(r.x(i))}" cy="${z(y(m.wert))}" r="${i === an ? 6 : 4}" stroke-width="2" fill="${wertfarbe("temp", m.wert, modus)}" style="stroke:${FLAECHE}"/>`;
  });
  return zeichnung(b, h, bild + monatsnamen(w.temp, w.jetzt, h, r), "Klimadiagramm: übliche Temperatur und üblicher Regen je Monat");
}
