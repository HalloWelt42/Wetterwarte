// Aus der Antwort des Servers die Werte für die einzelnen Kacheln (Sonne, Mond, UV, Luft, Pollen, Blitze, Messwerte),
// eine Wahrheit für Telefon und Desktop. Die Startansicht hat ihre Werte in szene.ts.
import type { Blitzwerte } from "../zeichnung/blitze";
import type { Mondwerte, Sonnenwerte } from "../zeichnung/gestirne";
import type { Luftwerte } from "../zeichnung/luft";
import type { Messwertbild } from "../zeichnung/messwerte";
import type { Pollenwert } from "../zeichnung/pollen";
import { SCHUTZ_AB, type Uvwerte } from "../zeichnung/uv";
import type { Verlaufwerte, Windstunde } from "../zeichnung/verlauf";
import { DRUCK_STABIL_HPA } from "./grenzen";
import { SCHADSTOFFE } from "./schadstoffe";
import type { Kompakt, Pollenart, Stunde } from "./kompakt";
import { mondstand, SYNODISCH } from "./mond";
import { bewoelkungWort, feuchteWort, pollenWortKurz, sichtWort, uvWort } from "./worte";
import { richtungLang } from "./wind";
import { kalendertag, minutenAmTag, stunde, tageBis, uhrzeit, vorZeit, wochentagKurz } from "./zeit";

const TAG_MS = 86_400_000;
const zahl = (v: number, stellen = 0): string => v.toFixed(stellen).replace(".", ",");

function dauer(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}

/** null, wenn die Sonne heute nicht auf- oder untergeht. */
export function sonnenwerte(d: Kompakt, zeit: Date): Sonnenwerte | null {
  const [heute, morgen] = d.tage;
  if (!heute?.sonnenaufgang || !heute.sonnenuntergang) return null;
  const zone = d.ort.zeitzone;
  const { sonnenaufgang: auf, sonnenuntergang: unter } = heute;
  const jetzt = zeit.getTime();
  const ziel = jetzt < Date.parse(auf) ? { name: "Aufgang", zeit: auf } : jetzt < Date.parse(unter) ? { name: "Untergang", zeit: unter } : morgen?.sonnenaufgang ? { name: "Aufgang", zeit: morgen.sonnenaufgang } : null;
  return {
    auf: minutenAmTag(auf, zone) / 60,
    unter: minutenAmTag(unter, zone) / 60,
    jetzt: minutenAmTag(zeit, zone) / 60,
    aufUhr: uhrzeit(auf, zone),
    unterUhr: uhrzeit(unter, zone),
    naechstes: ziel && { name: ziel.name, uhr: uhrzeit(ziel.zeit, zone), in: dauer(Date.parse(ziel.zeit) - jetzt) },
    laenge: dauer(heute.tageslaenge_s * 1000),
  };
}

const MOND_KURZ: Record<string, string> = {
  "zunehmende Sichel": "Sichel", "abnehmende Sichel": "Sichel", "erstes Viertel": "Halbmond", "letztes Viertel": "Halbmond", "zunehmender Mond": "zunehmend", "abnehmender Mond": "abnehmend",
};

export function mondwerte(zeit: Date, zone: string): Mondwerte {
  const m = mondstand(zeit);
  // Kalendertage in Ortszeit; auch der eben vergangene Voll- oder Neumond zählt noch als heute
  const satz = (name: string, tage: number): string => {
    const naechster = zeit.getTime() + tage * TAG_MS;
    const n = tageBis(new Date(naechster), zeit, zone);
    if (n === 0 || tageBis(new Date(naechster - SYNODISCH * TAG_MS), zeit, zone) === 0) return `${name} heute`;
    return n === 1 ? `${name} morgen` : `${name} in ${n} Tagen`;
  };
  return { phase: m.phase, prozent: Math.round(m.anteil * 100), name: m.name, kurz: MOND_KURZ[m.name] ?? m.name, voll: satz("Vollmond", m.tageBisVoll), neu: satz("Neumond", m.tageBisNeu) };
}

const stundenVonHeute = (d: Kompakt): { s: Stunde; i: number }[] =>
  d.stunden.map((s, i) => ({ s, i })).filter(({ s }) => kalendertag(s.zeit, d.ort.zeitzone) === d.tage[0]?.datum);

/** Nur bekannte Stunden: Die Liste beginnt sechs Stunden vor jetzt, abends fehlt also der Morgen. */
export function uvwerte(d: Kompakt): Uvwerte | null {
  const [j, tag] = [d.jetzt, d.tage[0]];
  if (!j || !tag) return null;
  const zone = d.ort.zeitzone;
  const uhr = (s: Stunde) => stunde(s.zeit, zone);
  const heute = stundenVonHeute(d);
  const noetig = heute.filter(({ s, i }) => i >= d.jetzt_index && s.uv >= SCHUTZ_AB);
  const erste = noetig[0];
  const ende = noetig.length ? uhr(noetig[noetig.length - 1].s) + 1 : 0;
  return {
    uv: j.uv,
    wort: uvWort(j.uv),
    max: tag.uv_max,
    reihe: heute.filter(({ s }) => s.uv > 0).map(({ s, i }) => ({ uhr: uhr(s), uv: i === d.jetzt_index ? j.uv : s.uv })),
    von: tag.sonnenaufgang ? Math.floor(minutenAmTag(tag.sonnenaufgang, zone) / 60) : 6,
    bis: tag.sonnenuntergang ? Math.ceil(minutenAmTag(tag.sonnenuntergang, zone) / 60) : 20,
    jetzt: uhr({ zeit: j.zeit } as Stunde),
    schutz: !erste ? null : erste.i === d.jetzt_index ? `Schutz bis ${ende} Uhr` : `Schutz ${uhr(erste.s)} bis ${ende} Uhr`,
    ohneSchutz: tag.uv_max >= SCHUTZ_AB ? "kein Schutz mehr" : "kein Schutz nötig",
  };
}

/** auswahl: Schlüssel der gewünschten Schadstoffe; ohne Angabe alle. */
export function luftwerte(d: Kompakt, auswahl: string[] = Object.keys(SCHADSTOFFE)): Luftwerte | null {
  if (!d.luft) return null;
  const { index, stufe, schadstoffe } = d.luft;
  return {
    index,
    wort: stufe.charAt(0).toLowerCase() + stufe.slice(1),
    stoffe: schadstoffe.flatMap((s) => (SCHADSTOFFE[s.schluessel] && auswahl.includes(s.schluessel) ? [{ ...SCHADSTOFFE[s.schluessel], wert: s.wert }] : [])),
  };
}

export type Pollentag = "heute" | "morgen" | "uebermorgen";
const TAG_DANACH: Record<Pollentag, Pollentag | null> = { heute: "morgen", morgen: "uebermorgen", uebermorgen: null };

/** Eigene Allergien zuerst, dann nach Stärke. allergien nennt Schlüssel oder Namen der Pflanzen. */
export function pollenwerte(d: Kompakt, allergien: string[], tag: Pollentag = "heute"): Pollenwert[] {
  const danach = TAG_DANACH[tag];
  const wert = (a: Pollenart): Pollenwert => ({
    schluessel: a.schluessel, name: a.titel, stufe: a[tag], wort: pollenWortKurz(a[tag]),
    danach: danach && a[danach] >= 0 ? a[danach] : null,
    allergie: allergien.includes(a.schluessel) || allergien.includes(a.titel),
  });
  return (d.pollen?.arten ?? []).map(wert).sort((a, b) => Number(b.allergie) - Number(a.allergie) || b.stufe - a.stufe);
}

/** Einschläge der letzten 30 Minuten im Umkreis (km). */
export function blitzwerte(d: Kompakt, umkreis: number, zeit: Date): Blitzwerte | null {
  const b = d.blitze;
  if (!b) return null;
  const nah = b.einschlaege.filter((e) => e.km <= umkreis);
  const naechster = nah.reduce<(typeof nah)[number] | null>((n, e) => (!n || e.km < n.km ? e : n), null);
  // Geliefert werden höchstens 200; gab es mehr, ist die Zahl eine Untergrenze
  const gekuerzt = b.anzahl_30 > b.einschlaege.length;
  return {
    umkreis,
    liste: nah.map((e) => ({ km: e.km, grad: e.grad, alt: Math.max(0, (zeit.getTime() - Date.parse(e.zeit)) / 60_000) })),
    anzahl: `${nah.length}${gekuerzt ? "+" : ""}`,
    naechster: naechster && { km: zahl(naechster.km, naechster.km < 10 ? 1 : 0), nah: naechster.km, lage: `im ${richtungLang(naechster.grad)}en` },
    zuletzt: vorZeit(nah[0]?.zeit ?? null, zeit, true),
  };
}

const ZURUECK_H = 6;

function verlaufAus(d: Kompakt, name: string, wert: (s: Stunde) => number, stunden: number, rest: Pick<Verlaufwerte, "farbe" | "einheit" | "mindestspanne">): Verlaufwerte {
  const von = Math.max(0, d.jetzt_index - ZURUECK_H);
  return { name, ...rest, jetzt: d.jetzt_index - von, reihe: d.stunden.slice(von, d.jetzt_index + stunden + 1).map((s) => ({ uhr: String(stunde(s.zeit, d.ort.zeitzone)), wert: wert(s) })) };
}

const GRAD = { farbe: "temp", einheit: "°", mindestspanne: 6 } as const;

export const temperaturverlauf = (d: Kompakt, stunden: number): Verlaufwerte => verlaufAus(d, "Temperaturverlauf", (s) => s.temp, stunden, GRAD);

export function windreihe(d: Kompakt, stunden: number): Windstunde[] {
  return d.stunden.slice(d.jetzt_index, d.jetzt_index + stunden + 1).map((s, i) => {
    const q = i === 0 && d.jetzt ? d.jetzt : s;
    return { uhr: String(stunde(s.zeit, d.ort.zeitzone)), wind: q.wind, boe: q.boeen, grad: q.wind_grad };
  });
}

function druckWort(hpa: number | null): string {
  if (hpa === null) return "";
  if (Math.abs(hpa) <= DRUCK_STABIL_HPA) return "gleichbleibend";
  return `${hpa > 0 ? "steigt" : "fällt"}${Math.abs(hpa) >= 3 ? " schnell" : ""}`;
}

/** Bild zu einem Wert der Auswahl "groesse"; null, wenn die Quelle ihn nicht liefert. voraus: Stunden im Verlauf. */
export function messwertbild(d: Kompakt, groesse: string, voraus: number): Messwertbild | null {
  const j = d.jetzt;
  if (!j) return null;
  const tag = d.tage[0];
  switch (groesse) {
    case "gefuehlt":
      return { art: "grad", titel: "Gefühlt", wert: j.gefuehlt, neben: { name: "gemessen", wert: j.temp }, tag: tag ? { tief: tag.tief, hoch: tag.hoch } : null, verlauf: verlaufAus(d, "Gefühlte Temperatur", (s) => s.gefuehlt, voraus, GRAD) };
    case "taupunkt":
      return { art: "grad", titel: "Taupunkt", wert: j.taupunkt, neben: { name: "Luft", wert: j.temp }, tag: null, verlauf: verlaufAus(d, "Taupunkt", (s) => s.taupunkt, voraus, GRAD) };
    case "druck":
      return { art: "druck", wert: j.druck, tendenz: j.druck_tendenz, wort: druckWort(j.druck_tendenz), verlauf: verlaufAus(d, "Luftdruck", (s) => s.druck, voraus, { farbe: null, einheit: "", mindestspanne: 8 }) };
    case "sicht":
      return j.sicht_km === null ? null : { art: "sicht", km: j.sicht_km, wort: sichtWort(j.sicht_km) };
    case "bewoelkung":
      return { art: "bewoelkung", prozent: j.bewoelkung, wort: bewoelkungWort(j.bewoelkung), tag: j.tag, verlauf: verlaufAus(d, "Bewölkung", (s) => s.bewoelkung, voraus, { farbe: null, einheit: " %", mindestspanne: 40 }) };
    case "regen_heute":
      return { art: "regen", heute: tag?.regen_mm ?? 0, tage: d.tage.slice(0, 7).map((t) => ({ name: wochentagKurz(`${t.datum}T12:00:00Z`, "UTC"), mm: t.regen_mm })) };
    case "boeen":
      return { art: "wind", reihe: windreihe(d, voraus) };
    default:
      return { art: "feuchte", wert: j.feuchte, wort: feuchteWort(j.feuchte), taupunkt: `${Math.round(j.taupunkt)}°`, verlauf: verlaufAus(d, "Luftfeuchte", (s) => s.feuchte, voraus, { farbe: "feuchte", einheit: " %", mindestspanne: 30 }) };
  }
}
