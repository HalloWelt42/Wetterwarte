// Aus der Antwort des Servers die Werte für die Zeichnungen, eine Wahrheit für Telefon und Desktop.
import type { Himmelswerte } from "../zeichnung/himmel";
import type { Jetztwerte, Kennwert } from "../zeichnung/jetzt";
import type { Regenwerte } from "../zeichnung/regen";
import type { Stundenwert } from "../zeichnung/stunden";
import type { Tagwert } from "../zeichnung/tage";
import type { Warnwert } from "../zeichnung/warnung";
import { wettercodes } from "./gemeinsam";
import type { Kompakt, Regen, Warnung } from "./kompakt";
import { mondstand } from "./mond";
import { beginnZeit, heute, kaumRegen, kommende, regenAb, volleStunde, warnlage } from "./rechnen";
import { sonnenhoehe } from "./sonne";
import { warnZeitraum } from "./warnzeit";
import { richtung } from "./wind";
import { wetterart, zustandText } from "./wetterbild";
import { kalendertag, stunde, wochentagKurz } from "./zeit";

const NASSE_CODES = new Set(wettercodes.gruppen.filter((g) => g.niederschlag).flatMap((g) => g.codes));
const MINDESTREGEN = 0.3; // mm/h; meldet der Zustand Regen, soll man ihn auch sehen
const VOLLER_NEBEL_KM = 0.2;
const NEBEL_AB_KM = 1;

export const alsGrad = (t: number): string => `${Math.round(t) || 0}°`;
const zahl = (v: number, stellen = 0): string => v.toFixed(stellen).replace(".", ",");
const mmText = (v: number): string => zahl(v, v < 9.95 ? 1 : 0);

/** Himmel über dem Ort im Augenblick. */
export function himmelswerte(d: Kompakt, zeit: Date): Himmelswerte | null {
  const j = d.jetzt;
  if (!j) return null;
  const art = wetterart(j.code);
  const gewitter = art === "gewitter" || art === "hagel";
  const rate = d.regen?.werte[0] ?? j.regen_mm;
  const faellt = NASSE_CODES.has(j.code) ? Math.max(rate, MINDESTREGEN) : gewitter ? rate : 0;
  const nebel = art === "nebel" ? 0.8 : j.sicht_km !== null && j.sicht_km < NEBEL_AB_KM && !faellt ? 0.8 - 0.4 * ((j.sicht_km - VOLLER_NEBEL_KM) / (NEBEL_AB_KM - VOLLER_NEBEL_KM)) : 0;
  return {
    hoehe: sonnenhoehe(zeit, d.ort.lat, d.ort.lon),
    // Wo etwas fällt, gehört eine Wolke hin, auch wenn das Modell die Bewölkung geringer sieht
    wolken: Math.max(j.bewoelkung, faellt || gewitter ? 70 : 0),
    wind: j.wind,
    regen: art === "schnee" ? 0 : faellt,
    schnee: art === "schnee" ? faellt * 4 : 0, // ein Millimeter Wasser sind viele Flocken
    nebel: Math.max(0, Math.min(1, nebel)),
    blitz: gewitter,
    mond: mondstand(zeit).phase,
  };
}

/** Kennzahlen unter der Temperatur, Schlüssel wie in den Einstellungen der Desktop-Kachel. */
export function kennwerte(d: Kompakt): Record<string, Kennwert> {
  const j = d.jetzt!;
  return {
    feuchte: { name: "Feuchte", wert: `${zahl(j.feuchte)} %` },
    wind: { name: `Wind ${richtung(j.wind_grad)}`, wert: `${zahl(j.wind)} km/h` },
    druck: { name: "Druck", wert: `${zahl(j.druck)} hPa` },
    ...(j.sicht_km === null ? {} : { sicht: { name: "Sicht", wert: j.sicht_km < 1 ? `${zahl(j.sicht_km * 1000)} m` : `${zahl(j.sicht_km)} km` } }),
    taupunkt: { name: "Taupunkt", wert: alsGrad(j.taupunkt) },
    bewoelkung: { name: "Wolken", wert: `${zahl(j.bewoelkung)} %` },
  };
}

export function jetztwerte(d: Kompakt, zeit: Date, kennzahlen: string[] = []): Jetztwerte | null {
  const j = d.jetzt;
  const oben = himmelswerte(d, zeit);
  if (!j || !oben) return null;
  const tag = heute(d);
  const alle = kennwerte(d);
  return {
    temp: alsGrad(j.temp),
    wort: zustandText(j.code),
    himmel: oben,
    werte: [
      { name: "gefühlt", wert: alsGrad(j.gefuehlt) },
      ...(tag ? [{ name: "Hoch", wert: alsGrad(tag.hoch) }, { name: "Tief", wert: alsGrad(tag.tief) }] : []),
      ...kennzahlen.flatMap((k) => (alle[k] ? [alle[k]] : [])),
    ],
  };
}

export function stundenwerte(d: Kompakt, anzahl: number): Stundenwert[] {
  return kommende(d, anzahl).map((s, i) => {
    const temp = i === 0 && d.jetzt ? d.jetzt.temp : s.temp; // die laufende Stunde zeigt dasselbe wie "Jetzt"
    return {
      uhr: String(stunde(s.zeit, d.ort.zeitzone)), temp, art: wetterart(s.code), wort: zustandText(s.code), tag: s.tag,
      mm: s.regen_mm, prozent: s.regen_wahrsch ?? 0, wind: s.wind, grad: s.wind_grad,
    };
  });
}

export function tagwerte(d: Kompakt, anzahl = 7): Tagwert[] {
  return d.tage.slice(0, anzahl).map((t) => ({
    name: wochentagKurz(`${t.datum}T12:00:00Z`, "UTC"), hoch: t.hoch, tief: t.tief, art: wetterart(t.code), mm: t.regen_mm,
  }));
}

const staerke = (mmh: number): string => (mmh < 2.5 ? "leicht" : mmh < 10 ? "mäßig" : "kräftig");

/** Der Satz zum Regen. Beginn und Ende kommen immer aus derselben Regel wie Hinweis und Mitteilung (regenAb). */
function regensatz(d: Kompakt, r: Regen): Pick<Regenwerte, "vor" | "gross" | "einheit" | "zusatz"> {
  const spitze = `bis ${mmText(r.max_mm_h)} mm/h`;
  if (r.beginn_min === 0 && r.ende_min !== null) return { vor: "Regen noch", gross: String(r.ende_min), einheit: "min", zusatz: [spitze] };
  if (r.beginn_min === 0) return { vor: "Regen", gross: mmText(r.max_mm_h), einheit: "mm/h", zusatz: ["über 2 Stunden", "über 2 h"] };
  if (r.beginn_min !== null) return { vor: "Regen in", gross: String(r.beginn_min), einheit: "min", zusatz: [`${staerke(r.max_mm_h)}, ${spitze}`, spitze, staerke(r.max_mm_h)] };
  const kaum = kaumRegen(r) ? "kaum Regen" : "trocken";
  const ab = regenAb(d);
  const zone = d.ort.zeitzone;
  if (!ab) return { vor: kaum === "trocken" ? "kein Regen in" : "kaum Regen in", gross: "24", einheit: "h", zusatz: [] };
  if (ab.jetzt) return { vor: "gerade", gross: "Regen", einheit: "", zusatz: [] };
  const morgen = kalendertag(ab.zeit, zone) !== kalendertag(d.zeit, zone);
  return {
    vor: `${kaum} bis${morgen ? " morgen" : ""}`,
    gross: beginnZeit(ab, zone),
    einheit: volleStunde(ab, zone) ? "Uhr" : "",
    zusatz: [ab.prozent !== null ? `dann ${zahl(ab.prozent)} %` : "dann Regen"],
  };
}

export function regenwerte(d: Kompakt): Regenwerte | null {
  const r = d.regen;
  if (!r) return null;
  const s = d.jetzt ?? d.stunden[d.jetzt_index];
  return { ...regensatz(d, r), werte: r.werte, schritt_min: r.schritt_min, art: s ? wetterart(s.code) : "wolkig", tag: s?.tag ?? true };
}

/** Wie viel der Warnzeit um ist; null vor dem Beginn oder ohne Ende. */
function laufVon(w: Warnung, zeit: Date): number | null {
  if (!w.von || !w.bis) return null;
  const [von, bis] = [Date.parse(w.von), Date.parse(w.bis)];
  if (zeit.getTime() < von || bis <= von) return null;
  return Math.min(1, (zeit.getTime() - von) / (bis - von));
}

export function warnwerte(d: Kompakt, zeit: Date): { liste: Warnwert[]; hinweis: string } {
  return {
    liste: (d.warnungen ?? []).map((w) => ({
      stufe: w.stufe, ereignis: w.ereignis, beschreibung: w.beschreibung, zeitraum: warnZeitraum(w.von, w.bis, zeit, d.ort.zeitzone), lauf: laufVon(w, zeit),
    })),
    hinweis: warnlage(d) === "ausserhalb" ? "amtlich nur für Deutschland" : "",
  };
}
