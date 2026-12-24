// Eigene Aufzeichnung gegen das Klimamittel (/wetter/klimavergleich): Abruf und Werte für Zeichnungen und Blatt, eine
// Wahrheit für Telefon und Desktop. Verglichen werden immer dieselben Tage, das rechnet der Server.
import type { Klimawerte, Regenvergleich } from "../zeichnung/klima";
import { hole } from "./api";

export interface Paar {
  ist: number;
  ueblich: number;
}

export interface Vergleichsmonat {
  jahr: number;
  monat: number;
  temperatur: Paar | null;
  regen: Paar | null;
}

export interface Klimavergleich {
  von: number;
  bis: number;
  monate: Vergleichsmonat[];
  tage: { datum: string; wert: number | null; ueblich: number; unten: number; oben: number }[];
}

export const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const monatKurz = (monat: number): string => MONATE[monat - 1].slice(0, 3);

export const STUNDE_MS = 3_600_000;
const speicher = new Map<string, { zeit: number; daten: Promise<Klimavergleich> }>();

/** Je Ort eine Stunde gemerkt, alle Kacheln teilen den Abruf; ein fehlgeschlagener wird nicht gemerkt. */
export function holeKlimavergleich(ort: string): Promise<Klimavergleich> {
  const e = speicher.get(ort);
  if (e && Date.now() - e.zeit < STUNDE_MS) return e.daten;
  const daten = hole<Klimavergleich>(`/wetter/klimavergleich/${encodeURIComponent(ort)}`);
  speicher.set(ort, { zeit: Date.now(), daten });
  daten.catch(() => {
    if (speicher.get(ort)?.daten === daten) speicher.delete(ort);
  });
  return daten;
}

/** Abweichung in Worten; unter einem halben Grad ist nichts auffällig. */
export function abweichungWort(grad: number): string {
  const wieviel = Math.abs(grad);
  if (wieviel < 0.5) return "wie üblich";
  return `${wieviel >= 2.5 ? "viel " : wieviel < 1 ? "etwas " : ""}${grad > 0 ? "wärmer" : "kälter"}`;
}

export const abweichung = (p: Paar): number => Math.round((p.ist - p.ueblich) * 10) / 10;

/** null, solange noch kein vollständiger Tag aufgezeichnet ist. */
export function klimawerte(v: Klimavergleich): Klimawerte | null {
  const monate = v.monate.flatMap((m) => (m.temperatur ? [{ name: monatKurz(m.monat), abweichung: abweichung(m.temperatur) }] : []));
  const letzter = v.monate.filter((m) => m.temperatur).at(-1);
  if (!letzter) return null;
  const jetzt = monate[monate.length - 1].abweichung;
  return {
    monat: MONATE[letzter.monat - 1],
    abweichung: jetzt,
    wort: abweichungWort(jetzt),
    monate,
    tage: v.tage.map((t) => ({ ...t, beginn: t.datum.endsWith("-01") ? monatKurz(Number(t.datum.slice(5, 7))) : null })),
    zeitraum: `${v.von} bis ${v.bis}`,
  };
}

export function regenvergleich(v: Klimavergleich): Regenvergleich | null {
  const monate = v.monate.flatMap((m) => (m.regen ? [{ ...m.regen, monat: m.monat }] : []));
  const letzter = monate.at(-1);
  if (!letzter || letzter.ueblich <= 0) return null;
  return { monat: MONATE[letzter.monat - 1], prozent: Math.round((letzter.ist / letzter.ueblich) * 100), monate: monate.map((m) => ({ name: monatKurz(m.monat), ist: m.ist, ueblich: m.ueblich })) };
}
