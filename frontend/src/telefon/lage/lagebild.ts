// Seite Lage (HELF-335): aus den Vorhersagewerten ein Satz, was los ist und was kommt, ein kurzer Ausblick
// und die Werte, die gerade auffallen. Reine Funktionen über der Telefon-Antwort; Schwellen und Worte
// stehen in regeln.json. Zeiten immer in der Zeitzone des Orts.
import { kalendertag, stunde as stundeIn } from "../../kern/zeit";
import { zustandText } from "../../kern/wetterbild";
import { tageZwischen, wochentag } from "../blaetter/datum";
import { uvZahl } from "../blaetter/worte";
import { grad, pollenWort, zahl } from "../format";
import type { Kompakt, Stunde, Tag } from "../../kern/kompakt";
import regeln from "./regeln.json";

/** Ein Stück Text; mit temp färbt die Oberfläche es nach der Temperaturstufe. */
export interface Teil {
  text: string;
  temp?: number;
}

export interface Ausblick {
  wann: string;
  code: number;
  tag: boolean; // Tagsymbol (sonst Nachtsymbol)
  titel: Teil[];
  text: string;
}

export interface Auffaellig {
  schluessel: string;
  symbol: string; // Bediensymbol (Font Awesome)
  titel: string;
  wert: string;
}

export interface Lagebild {
  satz: Teil[];
  unter: Teil[];
  ausblick: Ausblick[];
  auffaellig: Auffaellig[];
}

type Zustand = (typeof regeln.zustaende)[number];

/** Ein Abschnitt der nächsten Stunden: die kommende Nacht oder der (Rest-)Tag. */
interface Abschnitt {
  art: "nacht" | "tag";
  wann: string;
  stunden: Stunde[];
  tag: Tag | null; // Vorhersagetag eines Tagesabschnitts
  zustand: Zustand;
  code: number;
}

const GRAU = regeln.zustaende.find((z) => z.schluessel === "grau")!;

function zustandVonCode(code: number): Zustand {
  return regeln.zustaende.find((z) => z.codes.includes(code)) ?? GRAU;
}

/** Bestimmender Zustand einer Stundenfolge: Gewitter, Schnee, Regen und Nebel ab ihrer Mindestdauer, sonst das
 *  häufigste Himmelsbild. Dazu der häufigste Code dieses Zustands (für Symbol und Wort). */
function zustandVonStunden(stunden: Stunde[]): { zustand: Zustand; code: number } | null {
  if (!stunden.length) return null;
  const zaehle = (z: Zustand) => stunden.filter((s) => z.codes.includes(s.code)).length;
  const auffaellig = regeln.zustaende.find((z) => z.ab_stunden > 0 && zaehle(z) >= z.ab_stunden);
  const zustand =
    auffaellig ??
    regeln.zustaende.filter((z) => z.ab_stunden === 0).reduce((a, b) => (zaehle(b) > zaehle(a) ? b : a));
  const codes = stunden.map((s) => s.code).filter((c) => zustand.codes.includes(c));
  const code = codes.length ? haeufigster(codes) : zustand.codes[0];
  return { zustand, code };
}

function haeufigster(werte: number[]): number {
  const n = new Map<number, number>();
  for (const w of werte) n.set(w, (n.get(w) ?? 0) + 1);
  return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

const max = (werte: number[]) => Math.max(...werte);
/** Frost nach dem angezeigten (gerundeten) Wert, damit nie "Dauerfrost" neben "0°" steht. */
const frost = (t: number) => Math.round(t) < regeln.frost_unter;
const min = (werte: number[]) => Math.min(...werte);

function wortNach<T extends { unter: number; wort: string }>(liste: T[], wert: number): string {
  return (liste.find((w) => wert < w.unter) ?? liste[liste.length - 1]).wort;
}

function gross(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** Stunden ab einem Index, solange die Ortsstunde nicht die Grenze erreicht (die erste zählt immer). */
function bisStunde(stunden: Stunde[], zone: string, grenze: number): Stunde[] {
  const aus: Stunde[] = [];
  for (const s of stunden) {
    if (aus.length && stundeIn(s.zeit, zone) === grenze) break;
    aus.push(s);
  }
  return aus;
}

function abschnitte(d: Kompakt, jetzt: Date): [Abschnitt, Abschnitt] | null {
  const zone = d.ort.zeitzone;
  const kommend = d.stunden.slice(d.jetzt_index);
  if (!kommend.length) return null;
  const a = regeln.abschnitte;
  const h = stundeIn(jetzt, zone);
  const heute = kalendertag(jetzt, zone);
  const tagVon = (s: Stunde | undefined) => (s ? (d.tage.find((t) => t.datum === kalendertag(s.zeit, zone)) ?? null) : null);
  const baue = (art: "nacht" | "tag", wann: string, stunden: Stunde[], tag: Tag | null): Abschnitt => {
    const z = zustandVonStunden(stunden) ?? (tag ? { zustand: zustandVonCode(tag.code), code: tag.code } : { zustand: GRAU, code: 3 });
    return { art, wann, stunden, tag, ...z };
  };
  const nachtZuerst = h >= a.nacht_ab || h < a.tag_ab;
  if (nachtZuerst) {
    const nacht = bisStunde(kommend, zone, a.nacht_bis);
    const rest = kommend.slice(nacht.length);
    const tagStunden = bisStunde(rest, zone, a.tag_bis);
    const tag = tagVon(tagStunden[0]);
    const wann = tag && tageZwischen(heute, tag.datum) === 0 ? "heute" : "morgen";
    return [baue("nacht", "heute Nacht", nacht, null), baue("tag", wann, tagStunden, tag)];
  }
  const tagStunden = bisStunde(kommend, zone, a.tag_bis);
  const nacht = bisStunde(kommend.slice(tagStunden.length), zone, a.nacht_bis);
  return [baue("tag", "heute", tagStunden, tagVon(tagStunden[0])), baue("nacht", "heute Nacht", nacht, null)];
}

const tief = (ab: Abschnitt) => (ab.art === "tag" && ab.tag ? ab.tag.tief : min(ab.stunden.map((s) => s.temp)));
const hoch = (ab: Abschnitt) => (ab.art === "tag" && ab.tag ? ab.tag.hoch : max(ab.stunden.map((s) => s.temp)));
const boeen = (ab: Abschnitt) => max([...ab.stunden.map((s) => s.boeen), ab.tag?.boeen_max ?? 0]);

/** "Neblige Frostnacht, bis -2°." */
function satzAnfang(ab: Abschnitt): Teil[] {
  const nacht = ab.art === "nacht";
  const t = nacht ? tief(ab) : hoch(ab);
  const nomen = nacht
    ? frost(t) ? "Frostnacht" : "Nacht"
    : frost(t) ? "Frosttag" : t >= regeln.hitze_ab ? "Hitzetag" : "Tag";
  const stuermisch = boeen(ab) >= regeln.stuermisch_ab_boeen && ab.zustand.schluessel !== "gewittrig";
  const adjektiv = stuermisch ? "stürmisch" : nacht ? (ab.zustand.adjektiv_nacht ?? ab.zustand.adjektiv) : ab.zustand.adjektiv;
  return [{ text: `${gross(adjektiv)}${nacht ? "e" : "er"} ${nomen}, ` }, { text: `bis ${grad(t)}`, temp: t }, { text: "." }];
}

/** Was sich nach dem Bezugstag ändert: "Ab Dienstag wird es milder und nass." */
function trend(d: Kompakt, bezug: Tag, heute: string): string {
  const r = regeln.trend;
  const z0 = zustandVonCode(bezug.code);
  for (const t of d.tage.filter((t) => t.datum > bezug.datum)) {
    const z = zustandVonCode(t.code);
    const worte: string[] = [];
    const dt = t.hoch - bezug.hoch;
    if (dt >= r.temperatur_ab) worte.push(t.hoch < r.mild_unter ? "milder" : "wärmer");
    else if (dt <= -r.temperatur_ab) worte.push("kälter");
    if (z.nass && !z0.nass) worte.push(z.tag);
    else if (!z.nass && z0.nass) worte.push("trocken");
    if (worte.length) {
      const abstand = tageZwischen(heute, t.datum);
      const ab = abstand === 1 ? "morgen" : abstand === 2 ? "übermorgen" : wochentag(t.datum);
      return `Ab ${ab} wird es ${worte.join(" und ")}.`;
    }
  }
  return "In den nächsten Tagen ändert sich wenig.";
}

/** Zweiter Abschnitt in einem Satz: "Morgen wird es grau und kalt, höchstens 0°." */
function unterzeile(erster: Abschnitt, zweiter: Abschnitt): Teil[] {
  const verb = zweiter.zustand === erster.zustand ? "bleibt" : "wird";
  if (zweiter.art === "tag") {
    const t = hoch(zweiter);
    return [
      { text: `${gross(zweiter.wann)} ${verb} es ${zweiter.zustand.tag} und ${wortNach(regeln.temperaturworte, t)}, ` },
      { text: `höchstens ${grad(t)}`, temp: t },
      { text: "." },
    ];
  }
  const t = tief(zweiter);
  return [
    { text: `${gross(zweiter.wann)} ${verb} es ${zweiter.zustand.nacht}, ` },
    { text: `${frost(t) ? "Frost bis" : "tiefstens"} ${grad(t)}`, temp: t },
    { text: "." },
  ];
}

/** Zweite Zeile eines Ausblicks: Böen, Regenrisiko, Dauerfrost (nur bei Tagen) oder trocken mit Wind. */
function ausblickText(boe: number, regen: number[], dauerfrost: boolean, wind: number, zustand: Zustand): string {
  const r = regeln.ausblick;
  if (boe >= r.boeen_ab) return `Böen bis ${Math.round(boe)} km/h`;
  const p = regen.filter((w) => w >= r.regen_ab_prozent);
  if (p.length) {
    const art = zustand.schluessel === "winterlich" ? "Schneerisiko" : "Regenrisiko";
    const a = Math.round(min(p)), b = Math.round(max(p));
    return a === b ? `${b} % ${art}` : `${a} bis ${b} % ${art}`;
  }
  if (dauerfrost) return "Dauerfrost";
  return `trocken, ${wortNach(regeln.windworte, wind)}`;
}

function spanne(a: number, b: number): Teil[] {
  return Math.round(a) === Math.round(b)
    ? [{ text: grad(b), temp: b }]
    : [{ text: grad(a), temp: a }, { text: " bis " }, { text: grad(b), temp: b }];
}

function ausblickAbschnitt(ab: Abschnitt): Ausblick {
  const nacht = ab.art === "nacht";
  const t = nacht ? tief(ab) : hoch(ab);
  const titel: Teil[] = nacht
    ? [{ text: `${zustandText(ab.code)}, ${frost(t) ? "Frost " : ""}` }, { text: `bis ${grad(t)}`, temp: t }]
    : [{ text: `${zustandText(ab.code)}, ` }, ...spanne(tief(ab), hoch(ab))];
  const regen = ab.tag && !nacht ? [ab.tag.regen_wahrsch ?? 0] : ab.stunden.map((s) => s.regen_wahrsch ?? 0);
  const wind = max([...ab.stunden.map((s) => s.wind), nacht ? 0 : (ab.tag?.wind_max ?? 0)]);
  return { wann: ab.wann, code: ab.code, tag: !nacht, titel, text: ausblickText(boeen(ab), regen, !nacht && frost(hoch(ab)), wind, ab.zustand) };
}

/** Folgetage, gleiche Zustände zusammengefasst ("So bis Mo", "ab Dienstag" bis zum Ende der Vorhersage). */
function ausblickTage(tage: Tag[], heute: string, anzahl: number): Ausblick[] {
  const gruppen: Tag[][] = [];
  for (const t of tage) {
    const letzte = gruppen[gruppen.length - 1];
    const gleich = letzte && zustandVonCode(letzte[0].code) === zustandVonCode(t.code)
      && frost(letzte[0].hoch) === frost(t.hoch);
    if (gleich) letzte.push(t);
    else gruppen.push([t]);
  }
  // Mehr Gruppen als Platz: zuerst Nachbarn mit gleichem Himmel zusammenlegen (die nur Frost trennt), sonst die
  // letzten beiden, damit der Ausblick bis zum Ende der Vorhersage reicht
  while (gruppen.length > anzahl && gruppen.length > 1) {
    const i = gruppen.findIndex((g, j) => j > 0 && zustandVonCode(g[0].code) === zustandVonCode(gruppen[j - 1][0].code));
    const ab = i > 0 ? i - 1 : gruppen.length - 2;
    gruppen.splice(ab, 2, [...gruppen[ab], ...gruppen[ab + 1]]);
  }
  return gruppen.map((g, i) => {
    const erster = g[0], letzter = g[g.length - 1];
    const bisEnde = i === gruppen.length - 1 && g.length > 1;
    const name = (t: Tag) => (tageZwischen(heute, t.datum) === 1 ? "morgen" : wochentag(t.datum));
    const wann = g.length === 1 ? name(erster) : bisEnde ? `ab ${name(erster)}` : `${name(erster).slice(0, 2)} bis ${name(letzter).slice(0, 2)}`;
    const code = haeufigster(g.map((t) => t.code));
    const hochwert = max(g.map((t) => t.hoch));
    return {
      wann,
      code,
      tag: true,
      titel: [{ text: `${zustandText(code)}, ` }, ...spanne(min(g.map((t) => t.tief)), hochwert)],
      text: ausblickText(max(g.map((t) => t.boeen_max)), g.map((t) => t.regen_wahrsch ?? 0), frost(hochwert), max(g.map((t) => t.wind_max)), zustandVonCode(code)),
    };
  });
}

function auffaellige(d: Kompakt, jetzt: Date): Auffaellig[] {
  const r = regeln.auffaellig;
  const zone = d.ort.zeitzone;
  const naechste = d.stunden.slice(d.jetzt_index, d.jetzt_index + r.stunden);
  const liste: Auffaellig[] = [];
  if (naechste.length) {
    const boe = max(naechste.map((s) => s.boeen));
    if (boe >= r.boeen_ab) liste.push({ schluessel: "boeen", symbol: "fa-wind", titel: "Böen", wert: `${Math.round(boe)} km/h` });
    const heiss = max(naechste.map((s) => s.gefuehlt)), kalt = min(naechste.map((s) => s.gefuehlt));
    if (heiss >= r.gefuehlt_hitze_ab) liste.push({ schluessel: "gefuehlt", symbol: "fa-temperature-high", titel: "Gefühlt", wert: grad(heiss) });
    else if (kalt <= r.gefuehlt_kaelte_bis) liste.push({ schluessel: "gefuehlt", symbol: "fa-temperature-low", titel: "Gefühlt", wert: grad(kalt) });
  }
  const sicht = d.jetzt?.sicht_km;
  if (sicht != null && sicht < r.sicht_unter_km) liste.push({ schluessel: "sicht", symbol: "fa-eye-low-vision", titel: "Sicht", wert: `${zahl(sicht, 1)} km` });
  const heute = d.tage[0];
  if (heute && heute.uv_max >= r.uv_ab && stundeIn(jetzt, zone) < r.uv_bis_stunde)
    liste.push({ schluessel: "uv", symbol: "fa-sun", titel: "UV", wert: uvZahl(heute.uv_max) });
  const pollen = d.pollen?.arten.reduce<null | { titel: string; heute: number }>((a, b) => (!a || b.heute > a.heute ? b : a), null);
  if (pollen && pollen.heute >= r.pollen_ab) liste.push({ schluessel: "pollen", symbol: "fa-seedling", titel: pollen.titel, wert: pollenWort(pollen.heute) });
  if (d.luft && d.luft.index >= r.luft_ab) liste.push({ schluessel: "luft", symbol: "fa-lungs", titel: "Luft", wert: d.luft.stufe });
  return liste.slice(0, r.hoechstens);
}

export function lagebild(d: Kompakt, jetzt: Date): Lagebild | null {
  const ab = abschnitte(d, jetzt);
  if (!ab) return null;
  const [erster, zweiter] = ab;
  const heute = kalendertag(jetzt, d.ort.zeitzone);
  const bezug = (erster.art === "tag" ? erster.tag : zweiter.tag) ?? d.tage[0];
  const satz = bezug ? [...satzAnfang(erster), { text: ` ${trend(d, bezug, heute)}` }] : satzAnfang(erster);
  const vorne = [ausblickAbschnitt(erster), ausblickAbschnitt(zweiter)];
  const folgetage = bezug ? d.tage.filter((t) => t.datum > bezug.datum) : [];
  return {
    satz,
    unter: unterzeile(erster, zweiter),
    ausblick: [...vorne, ...ausblickTage(folgetage, heute, regeln.ausblick.eintraege - vorne.length)],
    auffaellig: auffaellige(d, jetzt),
  };
}
