// Ein Messwert als Bild: Thermometer, Tropfen, Barometer, Landschaft im Dunst, Himmelsausschnitt, Regenglas. In
// breiten Kacheln steht der Verlauf daneben.
import { bildfarbe, FELD, FLAECHE, MARKIERT, mische, schriftAufBild, TEXT, TEXT_2, TEXT_3, wertfarbe, type Modus } from "./farben";
import { bogen, eingepasst, flaeche, glas, istSchmal, mittig, titel, welle } from "./bausteine";
import { sonne, sterne, wolke } from "./himmel";
import { glatt, kennung, klemme, kreisPunkt, kurve, text, verlauf, wertverlauf, z, zeile, zufall } from "./svg";
import { verlaufsfeld, zeichneWindverlauf, type Verlaufwerte, type Windstunde } from "./verlauf";

export interface Gradwert {
  art: "grad";
  titel: string;
  wert: number;
  neben: { name: string; wert: number };
  /** Spanne des Tags, in der der Wert liegt. */
  tag: { tief: number; hoch: number } | null;
  verlauf: Verlaufwerte;
}
export interface Feuchtewert { art: "feuchte"; wert: number; wort: string; taupunkt: string; verlauf: Verlaufwerte }
export interface Druckwert { art: "druck"; wert: number; tendenz: number | null; wort: string; verlauf: Verlaufwerte }
export interface Sichtwert { art: "sicht"; km: number; wort: string }
export interface Wolkenwert { art: "bewoelkung"; prozent: number; wort: string; tag: boolean; verlauf: Verlaufwerte }
export interface Regenmenge { art: "regen"; heute: number; tage: { name: string; mm: number }[] }
export interface Windreihe { art: "wind"; reihe: Windstunde[] }
export type Messwertbild = Gradwert | Feuchtewert | Druckwert | Sichtwert | Wolkenwert | Regenmenge | Windreihe;

const alsGrad = (t: number): string => `${Math.round(t) || 0}°`;
const komma = (v: number): string => v.toFixed(1).replace(".", ",");
const mmText = (mm: number): string => (mm < 0.05 ? "0" : mm >= 9.95 ? String(Math.round(mm)) : komma(mm));
const gradfarbe = (t: number, modus: Modus): string => wertfarbe("temp", t, modus, true);

/** Bild links im Feld, Verlauf rechts daneben. */
const mitVerlauf = (feld: string, v: Verlaufwerte, b: number, h: number, modus: Modus): string =>
  `<g transform="translate(0 ${z((h - 122) / 2)})">${feld}</g>${verlaufsfeld(v, 134, b - 12, 6, h, modus)}`;

// ---- Temperatur ----

const [THERMO_TIEF, THERMO_HOCH] = [-20, 40];

function thermometer(w: Gradwert, modus: Modus): string {
  const [oben, unten] = [14, 106];
  const y = (t: number) => unten + (oben - unten) * klemme((t - THERMO_TIEF) / (THERMO_HOCH - THERMO_TIEF), 0, 1);
  const [id, schnitt] = [kennung(), kennung()];
  const zeiger = y(w.neben.wert);
  return titel(w.titel, 80)
    + text(9, 70, alsGrad(w.wert), 42, { dicke: 700, farbe: gradfarbe(w.wert, modus), fest: true, platz: 82 })
    + text(10, 91, w.neben.name, 14, { farbe: TEXT_2, platz: 74 })
    + text(10, 110, alsGrad(w.neben.wert), 17, { dicke: 700, farbe: gradfarbe(w.neben.wert, modus) })
    + `<defs>${wertverlauf(id, "temp", THERMO_TIEF, unten, THERMO_HOCH, oben, modus)}<clipPath id="${schnitt}"><rect x="98" y="${z(y(w.wert))}" width="12" height="${z(112 - y(w.wert))}"/></clipPath></defs>`
    + `<rect x="98" y="10" width="12" height="102" rx="6" style="fill:${FELD}"/><g clip-path="url(#${schnitt})"><rect x="98" y="10" width="12" height="102" rx="6" fill="url(#${id})"/></g>`
    + `<path d="M98,${z(y(0))} h12" stroke-width="1.6" opacity=".7" style="stroke:${TEXT}"/><path d="M95,${z(zeiger)} l-8,-5 v10 z" fill="${wertfarbe("temp", w.neben.wert, modus)}"/>`;
}

/** Tiefst- bis Höchstwert des Tags als Band, der Wert als Punkt darauf. */
function tagesband(w: Gradwert, tag: { tief: number; hoch: number }, b: number, h: number, modus: Modus): string {
  const [x0, x1] = [122, b - 14];
  const von = Math.min(tag.tief, w.wert, w.neben.wert) - 1;
  const bis = Math.max(tag.hoch, w.wert, w.neben.wert) + 1;
  const x = (t: number) => x0 + ((x1 - x0) * (t - von)) / (bis - von);
  const y = h / 2 + 1;
  const id = kennung();
  const stufen = Array.from({ length: 9 }, (_, k) => `<stop offset="${k / 8}" stop-color="${wertfarbe("temp", tag.tief + ((tag.hoch - tag.tief) * k) / 8, modus)}"/>`);
  return titel(w.titel, 110)
    + text(9, y + 16, alsGrad(w.wert), 50, { dicke: 700, farbe: gradfarbe(w.wert, modus), fest: true, platz: 104 })
    + zeile(10, y + 45, [[w.neben.name, 15, { farbe: TEXT_2, platz: 72 }], [alsGrad(w.neben.wert), 17, { dicke: 700, farbe: gradfarbe(w.neben.wert, modus) }]])
    + `<defs><linearGradient id="${id}">${stufen.join("")}</linearGradient></defs><rect x="${x0}" y="${z(y - 6)}" width="${z(x1 - x0)}" height="12" rx="6" style="fill:${FELD}"/><rect x="${z(x(tag.tief))}" y="${z(y - 6)}" width="${z(Math.max(12, x(tag.hoch) - x(tag.tief)))}" height="12" rx="6" fill="url(#${id})"/>`
    + `<circle cx="${z(x(w.wert))}" cy="${z(y)}" r="9.5" style="fill:${FLAECHE}"/><circle cx="${z(x(w.wert))}" cy="${z(y)}" r="6.5" style="fill:${TEXT}"/>`
    + text(x0, y - 17, alsGrad(tag.tief), 16, { dicke: 700, farbe: gradfarbe(tag.tief, modus) })
    + text(x1, y - 17, alsGrad(tag.hoch), 16, { dicke: 700, anker: "end", farbe: gradfarbe(tag.hoch, modus) })
    + text(x0, y + 27, "Tief", 13.5, { farbe: TEXT_2 }) + text(x1, y + 27, "Hoch", 13.5, { anker: "end", farbe: TEXT_2 });
}

// ---- Luftfeuchte ----

function tropfen(w: Feuchtewert, modus: Modus): string {
  const id = kennung();
  const y = 86 - (w.wert / 100) * 76;
  const farbe = wertfarbe("feuchte", w.wert, modus);
  const imWasser = w.wert > 38 ? (modus === "nacht" ? "#1a0302" : "#ffffff") : TEXT;
  return `<defs><clipPath id="${id}"><path d="M61,6 C70,22 88,38 88,58 A27,27 0 0 1 34,58 C34,38 52,22 61,6 Z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="122" height="100" style="fill:${FELD}"/>${welle(30, y, 62, 90, 5, farbe, 4)}<g opacity=".55">${welle(30, y + 3, 62, 90, -4, farbe, 6)}</g><ellipse cx="50" cy="39" rx="2.8" ry="7" fill="${bildfarbe("#ffffff", modus)}" opacity="${modus === "nacht" ? 0.1 : 0.28}" transform="rotate(28 50 39)"/></g>`
    + text(61, 69, `${Math.round(w.wert)}%`, w.wert >= 99.5 ? 21 : 25, { anker: "middle", dicke: 700, farbe: imWasser, fest: true })
    + text(61, 110, w.wort, 15, { anker: "middle", dicke: 600, platz: 112 });
}

// ---- Luftdruck ----

const [DRUCK_TIEF, DRUCK_HOCH] = [960, 1050];
const DRUCK_WEIT = 130; // Grad nach links und rechts

function barometer(w: Druckwert, cx: number, cy: number, r: number, modus: Modus): string {
  const winkel = (p: number) => -DRUCK_WEIT + ((klemme(p, DRUCK_TIEF, DRUCK_HOCH) - DRUCK_TIEF) / (DRUCK_HOCH - DRUCK_TIEF)) * 2 * DRUCK_WEIT;
  const tendenz = w.tendenz ?? 0;
  const [vorher, nun] = [winkel(w.wert - tendenz), winkel(w.wert)];
  const farbe = tendenzfarbe(tendenz, modus);
  let bild = `<path d="${bogen(cx, cy, r, -DRUCK_WEIT, DRUCK_WEIT)}" fill="none" stroke-width="9" stroke-linecap="round" style="stroke:${FELD}"/>`;
  if (Math.abs(nun - vorher) > 0.8) bild += `<path d="${bogen(cx, cy, r, Math.min(vorher, nun), Math.max(vorher, nun))}" fill="none" stroke-width="9" style="stroke:${farbe}"/>`;
  for (let p = DRUCK_TIEF; p <= DRUCK_HOCH; p += 10) {
    const gross = p % 30 === 0;
    const [x1, y1] = kreisPunkt(cx, cy, r - 8, winkel(p));
    const [x2, y2] = kreisPunkt(cx, cy, r - (gross ? 15 : 12), winkel(p));
    bild += `<path d="M${z(x1)},${z(y1)} L${z(x2)},${z(y2)}" stroke-width="${gross ? 2 : 1.2}" style="stroke:${TEXT_3}"/>`;
  }
  const [x1, y1] = kreisPunkt(cx, cy, r - 17, nun);
  const [x2, y2] = kreisPunkt(cx, cy, r + 4, nun);
  return `${bild}<path d="M${z(x1)},${z(y1)} L${z(x2)},${z(y2)}" stroke-width="4.5" stroke-linecap="round" style="stroke:${TEXT}"/>`
    + text(cx, cy + 6, Math.round(w.wert), 23, { anker: "middle", dicke: 700, fest: true })
    + text(cx, cy + 21, "hPa", 14.5, { anker: "middle", farbe: TEXT_2, platz: 34 });
}

const STEIGT_AB = 1; // hPa in 3 Stunden; darunter bleibt der Pfeil grau

function tendenzfarbe(tendenz: number, modus: Modus): string {
  if (Math.abs(tendenz) < STEIGT_AB) return TEXT_2;
  return modus === "hell" ? (tendenz > 0 ? "#1f8a5c" : "#c4591a") : bildfarbe(tendenz > 0 ? "#38c98b" : "#ff8a3a", modus);
}

const tendenzpfeil = (x: number, y: number, tendenz: number, modus: Modus): string =>
  `<g transform="translate(${z(x)} ${z(y)}) rotate(${z(klemme(-tendenz * 16, -60, 60))})"><path d="M-10,0 H8 M2,-7 L9,0 L2,7" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="stroke:${tendenzfarbe(tendenz, modus)}"/></g>`;

const druckKlein = (w: Druckwert, modus: Modus): string => barometer(w, 61, 62, 48, modus) + (w.tendenz === null ? "" : tendenzpfeil(61, 105, w.tendenz, modus));

function druckBreit(w: Druckwert, b: number, h: number, modus: Modus): string {
  const mitte = h / 2;
  const x = 132;
  const angabe = w.tendenz === null ? "" : `${w.tendenz > 0 ? "+" : ""}${komma(w.tendenz)} in 3 h`;
  const breit = b >= 330;
  return `<g transform="translate(0 ${z(mitte - 61)})">${druckKlein(w, modus)}</g>`
    + text(x, 23, w.wort, 16.5, { dicke: 700, platz: breit ? 120 : b - x - 10 })
    + (breit ? text(b - 12, 23, angabe, 14.5, { anker: "end", farbe: TEXT_2, platz: 110 }) : text(x, 42, angabe, 14, { farbe: TEXT_2, platz: b - x - 10 }))
    + verlaufsfeld(w.verlauf, x, b - 12, breit ? 32 : 48, h, modus);
}

// ---- Sicht ----

/** Bergketten in echter Entfernung (km), Lage, Höhe des Umrisses, Farbe, Zufall. */
const KETTEN: [km: number, y: number, hub: number, farbe: string, saat: number][] = [
  [45, 0.33, 13, "#3d5c86", 3], [18, 0.43, 11, "#3b6470", 7], [6, 0.52, 9, "#3a6b50", 2], [2, 0.62, 7, "#356a3c", 9], [0.35, 0.74, 5, "#2b5a30", 5],
];

function sichtText(km: number): [string, string] {
  if (km < 1) return [String(Math.round(km * 100) * 10), "m"];
  return [km < 10 ? komma(km) : String(Math.round(km)), "km"];
}

/** Der Kontrast jeder Kette fällt mit exp(-3,9 * Entfernung / Sicht), so wie die Sichtweite festgelegt ist. */
function landschaft(w: Sichtwert, b: number, h: number, modus: Modus): string {
  const klar = glatt(w.km, 1, 40);
  const dunst = mische("#a9d2f2", "#c9d2da", 1 - glatt(w.km, 1, 25));
  const f = (hex: string) => bildfarbe(hex, modus);
  const [himmel, schatten] = [kennung(), kennung()];
  let bild = `<defs>${verlauf(himmel, f(mische("#b7c1ca", "#3f8fe0", klar)), f(dunst))}</defs>${flaeche(b, h, `url(#${himmel})`)}`;
  for (const [km, lage, hub, farbe, saat] of KETTEN) {
    const kontrast = Math.exp((-3.9 * km) / Math.max(0.02, w.km));
    const q = zufall(saat);
    const n = Math.max(5, Math.round(b / 50));
    const y = h * lage;
    const punkte = Array.from({ length: n + 1 }, (_, i): [number, number] => [-10 + (i * (b + 20)) / n, y + (q() - 0.5) * hub * 2.2]);
    bild += `<path d="${kurve(punkte)} V${z(h)} H-10 Z" fill="${f(mische(dunst, farbe, kontrast))}"/>`;
    if (km === 0.35) {
      const baum = (x: number, i: number) => `<path d="M${z(x)},${z(y - 18 - i * 3)} l9,24 h-18 z M${z(x)},${z(y - 28 - i * 3)} l7,18 h-14 z"/>`;
      bild += `<g fill="${f(mische(dunst, "#1f4a26", kontrast))}">${[0.12, 0.2, 0.86].map((anteil, i) => baum(b * anteil, i)).join("")}</g>`;
    }
  }
  return `${bild}<defs><linearGradient id="${schatten}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f("#07101c")}" stop-opacity="0"/><stop offset="1" stop-color="${f("#07101c")}" stop-opacity="${modus === "nacht" ? 0.9 : 0.74}"/></linearGradient></defs><rect y="${z(h * 0.38)}" width="${z(b)}" height="${z(h * 0.62)}" fill="url(#${schatten})"/>`;
}

function sicht(w: Sichtwert, b: number, h: number, schmal: boolean, modus: Modus): string {
  const [zahl, einheit] = sichtText(w.km);
  const farbe = schriftAufBild(modus);
  const wert = (x: number, y: number, g: number) => zeile(x, y, [[zahl, g, { dicke: 700, farbe, fest: true }], [einheit, g * 0.46, { dicke: 600, farbe, fest: true }]]);
  const ort = text(10, 21, "Sicht", 14, { dicke: 600, farbe: modus === "nacht" ? farbe : "#0d1b2c", platz: 80 });
  return landschaft(w, b, h, modus) + ort + (schmal
    ? wert(9, h - 27, 31) + text(10, h - 9, w.wort, 14.5, { dicke: 600, farbe, platz: b - 20 })
    : wert(11, h - 14, 38) + text(b - 12, h - 14, w.wort, 17, { anker: "end", dicke: 600, farbe, platz: b - 130 }));
}

// ---- Bewölkung ----

const WOLKENPLATZ = [[0, 0], [-22, -14], [20, 16], [-18, 20], [24, -16], [0, -30], [2, 31], [-34, 4], [35, 3], [-12, -4], [12, 6], [-28, -28], [28, 30], [-30, 26], [30, -30], [10, -18], [-8, 14]];

function himmelsausschnitt(w: Wolkenwert, modus: Modus): string {
  const [schnitt, blau] = [kennung(), kennung()];
  const q = zufall(2);
  const f = (hex: string) => bildfarbe(hex, modus);
  const [hell, dunkel] = w.tag ? ["#ffffff", "#c2d0de"] : ["#7a8a9d", "#465466"];
  let bild = `<defs><clipPath id="${schnitt}"><circle cx="61" cy="50" r="42"/></clipPath><radialGradient id="${blau}"><stop offset="0" stop-color="${f(w.tag ? "#2f7fd6" : "#0b1430")}"/><stop offset="1" stop-color="${f(w.tag ? "#8fc6f2" : "#22365e")}"/></radialGradient></defs><g clip-path="url(#${schnitt})"><circle cx="61" cy="50" r="42" fill="url(#${blau})"/>`;
  if (w.prozent < 90) bild += w.tag ? sonne(74, 36, 8, 0, modus) : `<g transform="translate(18 8)">${sterne(86, 120, 24, modus)}</g>`;
  bild += `<g class="z-zieh" style="--dauer:26s;--weg:7px">`;
  for (const [i, [dx, dy]] of WOLKENPLATZ.slice(0, Math.round((w.prozent / 100) * WOLKENPLATZ.length)).entries()) {
    const breite = 34 + q() * 14 + (w.prozent > 90 ? 14 : 0);
    bild += wolke(61 + dx - breite / 2, 50 + dy - breite * 0.32, breite, mische(hell, dunkel, q() * 0.35), dunkel, i & 1, modus);
  }
  return `${bild}</g></g>` + zeile(61, 113, [[Math.round(w.prozent), 19, { dicke: 700 }], ["% Wolken", 14, { farbe: TEXT_2, platz: 66 }]], "middle");
}

// ---- Regen ----

const VOLLES_GLAS = 100; // mm; feste Teilung, damit mehr Regen immer höher steht
const fuellhoehe = (mm: number): number => Math.min(1, Math.sqrt(mm / VOLLES_GLAS));
const glasFuer = (mm: number) => ({ mm, voll: mm / (fuellhoehe(mm) || 1) || 1 });

function regenHeute(mm: number, modus: Modus): string {
  let bild = titel("Heute", 66) + glas(80, 14, 30, 96, glasFuer(mm), modus);
  for (const strich of [5, 20, 50]) bild += `<path d="M80,${z(110 - fuellhoehe(strich) * 90)} h7" stroke-width="1.4" opacity=".55" style="stroke:${TEXT}"/>`;
  return bild + text(9, 76, mmText(mm), 36, { dicke: 700, farbe: mm ? wertfarbe("regen", mm / 4, modus, true) : TEXT_2, fest: true, platz: 66 }) + text(10, 96, "mm Regen", 14, { farbe: TEXT_2, platz: 66 });
}

function regentage(w: Regenmenge, b: number, h: number, modus: Modus): string {
  const summe = w.tage.reduce((a, t) => a + t.mm, 0);
  const s = (b - 22) / Math.max(1, w.tage.length);
  const breite = klemme(s * 0.6, 18, 34);
  let bild = titel(`Regen ${w.tage.length} Tage`, 130) + text(b - 11, 21, `${mmText(summe)} mm`, 15, { anker: "end", dicke: 700, platz: 90 });
  w.tage.forEach((t, k) => {
    const mitte = 11 + s * (k + 0.5);
    if (k === 0) bild += `<rect x="${z(11 + 1)}" y="27" width="${z(s - 2)}" height="${z(h - 31)}" rx="6" style="fill:${MARKIERT}"/>`;
    bild += glas(mitte - breite / 2, 46, breite, h - 72, glasFuer(t.mm), modus)
      + text(mitte, 41, t.mm >= 0.95 ? Math.round(t.mm) : t.mm > 0.04 ? "<1" : "", 13.5, { anker: "middle", dicke: 600, platz: s - 4 })
      + text(mitte, h - 9, t.name, 13.5, { anker: "middle", farbe: TEXT_2, platz: s - 4 });
  });
  return bild;
}

// ---- Auswahl ----

function klein(w: Exclude<Messwertbild, Windreihe | Sichtwert>, modus: Modus): string {
  if (w.art === "grad") return thermometer(w, modus);
  if (w.art === "feuchte") return tropfen(w, modus);
  if (w.art === "druck") return druckKlein(w, modus);
  if (w.art === "bewoelkung") return himmelsausschnitt(w, modus);
  return regenHeute(w.heute, modus);
}

function breit(w: Exclude<Messwertbild, Windreihe | Sichtwert>, b: number, h: number, modus: Modus): string {
  if (w.art === "druck") return druckBreit(w, b, h, modus);
  if (w.art === "regen") return regentage(w, b, h, modus);
  if (w.art === "grad" && w.tag && b < 330) return tagesband(w, w.tag, b, h, modus);
  return mitVerlauf(klein(w, modus), w.verlauf, b, h, modus);
}

function namen(w: Messwertbild): string {
  switch (w.art) {
    case "grad": return `${w.titel} ${alsGrad(w.wert)}, ${w.neben.name} ${alsGrad(w.neben.wert)}`;
    case "feuchte": return `Luftfeuchte ${Math.round(w.wert)} %, ${w.wort}`;
    case "druck": return `Luftdruck ${Math.round(w.wert)} hPa, ${w.wort}`;
    case "sicht": return `Sicht ${sichtText(w.km).join(" ")}, ${w.wort}`;
    case "bewoelkung": return `Bewölkung ${Math.round(w.prozent)} %, ${w.wort}`;
    case "regen": return `Regen heute ${mmText(w.heute)} mm`;
    case "wind": return "Wind";
  }
}

export function zeichneMesswert(w: Messwertbild, b: number, h: number, modus: Modus, marke: number | null = null): string {
  if (w.art === "wind") return zeichneWindverlauf(w.reihe, b, h, modus, marke);
  const schmal = istSchmal(b, h);
  const inhalt = (B: number, H: number) => (w.art === "sicht" ? sicht(w, B, H, schmal, modus) : schmal ? mittig(B, H, klein(w, modus)) : breit(w, B, H, modus));
  return eingepasst(b, h, [schmal ? 122 : 250, 122], namen(w), inhalt);
}
