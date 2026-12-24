// Kleine Auswertungen der Telefon-Antwort, die mehrere Kacheln und Blätter brauchen.
import { kalendertag, stunde as stundeIn, teile, uhrzeit } from "../kern/zeit";
import type { Ereignis, Kompakt, Regen, Stunde } from "./typen";

/** Stunden ab jetzt (die laufende zuerst). */
export function kommende(d: Kompakt, anzahl: number): Stunde[] {
  return d.stunden.slice(d.jetzt_index, d.jetzt_index + anzahl);
}

const NASS_AB = 0.2; // mm je Stunde, wie NASS_AB in backend lage.py
const PROZENT_AB = 50; // ab dieser Wahrscheinlichkeit zählt eine Stunde als Regen
const STUNDE = 3_600_000;

export interface Regenbeginn {
  zeit: string;
  jetzt: boolean;
  prozent: number | null; // null: die Wahrscheinlichkeit der Stunde stützt den Beginn nicht (Radar weiß es genauer)
}

const prozentVon = (s: Stunde | undefined): number | null => ((s?.regen_wahrsch ?? 0) >= PROZENT_AB ? s!.regen_wahrsch : null);

/** Wann der nächste Regen beginnt (24 Stunden), eine Antwort für alle Kacheln und Blätter. Es gilt die genaueste
 *  Quelle: was gerade fällt, dann der Beginn aus der Lage (Radar vor Modell, 6 Stunden, wie im Hinweis oben),
 *  danach die Stundenvorhersage. Stunden, die die Kurzfrist schon trocken sieht, zählen nicht. */
export function regenAb(d: Kompakt): Regenbeginn | null {
  const ereignis = d.lage?.find((e) => e.art === "niederschlag");
  if (d.regen?.beginn_min === 0 || ereignis?.laeuft) return { zeit: d.zeit, jetzt: true, prozent: null };
  if (ereignis?.beginn) {
    const t = Date.parse(ereignis.beginn);
    const s = d.stunden.find((s) => Date.parse(s.zeit) <= t && t < Date.parse(s.zeit) + STUNDE);
    return { zeit: ereignis.beginn, jetzt: false, prozent: prozentVon(s) };
  }
  // Eine Stunde gilt als von der Kurzfrist abgedeckt, wenn mindestens ihre halbe Dauer darin liegt
  const gedeckt = d.regen ? Date.parse(d.zeit) + d.regen.werte.length * d.regen.schritt_min * 60_000 : 0;
  const s = kommende(d, 24).find(
    (s) => (prozentVon(s) !== null || s.regen_mm >= NASS_AB) && Date.parse(s.zeit) + STUNDE / 2 > gedeckt,
  );
  return s ? { zeit: s.zeit, jetzt: s === d.stunden[d.jetzt_index], prozent: prozentVon(s) } : null;
}

/** Regenbeginn, wenn er noch auf den heutigen Tag des Orts fällt. */
export function regenHeute(d: Kompakt): Regenbeginn | null {
  const r = regenAb(d);
  return r && kalendertag(r.zeit, d.ort.zeitzone) === kalendertag(d.zeit, d.ort.zeitzone) ? r : null;
}

/** In der Kurzfrist fällt etwas, aber keine 15 Minuten am Stück. */
export function kaumRegen(r: Regen): boolean {
  return r.beginn_min === null && r.max_mm_h >= NASS_AB;
}

export const volleStunde = (r: Regenbeginn, zone: string): boolean => teile(r.zeit, zone).minute === 0;

/** Uhrzeit des Beginns: "8" zur vollen Stunde, sonst "06:20". */
export function beginnZeit(r: Regenbeginn, zone: string): string {
  return volleStunde(r, zone) ? String(stundeIn(r.zeit, zone)) : uhrzeit(r.zeit, zone);
}

/** Zeile unter dem nächsten Ereignis: Steht dort der nächste Regen, während noch ein Rest fällt, sagt sie das dazu. */
export function hinweisUnter(d: Kompakt, naechstes: Ereignis): string {
  if (naechstes.art !== "niederschlag" || d.regen?.beginn_min !== 0) return "Was kommt";
  return d.regen.ende_min ? `Es regnet noch ${d.regen.ende_min} Minuten` : "Es regnet gerade";
}

/** Kurzer Kopfzusatz "Regen ab 17 Uhr" (oder leer, wenn es trocken bleibt). */
export function regenAbText(d: Kompakt, mitUhr = true): string {
  const r = regenAb(d);
  if (!r) return "";
  if (r.jetzt) return "Regen jetzt";
  return `Regen ab ${beginnZeit(r, d.ort.zeitzone)}${mitUhr ? " Uhr" : ""}`;
}

/** Hoch und Tief von heute (erster Vorhersagetag). */
export function heute(d: Kompakt): { hoch: number; tief: number } | null {
  const t = d.tage[0];
  return t ? { hoch: t.hoch, tief: t.tief } : null;
}

/** Warnlage am Ort: Liste (auch leer), Quelle ausgefallen, oder Ort außerhalb des Warngebiets
 *  (der Wetterdienst warnt nur für Deutschland; dann gibt es schlicht keine amtlichen Warnungen). */
export type Warnlage = "liste" | "unbekannt" | "ausserhalb";

export function warnlage(d: Kompakt): Warnlage {
  if (d.bereiche.warnungen.status === "fehlt") return "unbekannt";
  return d.warnungen === null ? "ausserhalb" : "liste";
}
