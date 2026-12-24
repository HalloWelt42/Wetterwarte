// Der Wind in drei Ansichten: Kompass mit fliegenden Streifen, Windsack wie am Flugplatz, Baum nach Windstärke.
// Jede gibt es in allen Formen. Aus denselben Werten entsteht immer dasselbe Bild.
import { beaufort, richtung, richtungLang, windWortKurz } from "../kern/wind";
import { bildfarbe, FELD, FLAECHE, schriftAufBild, TEXT, TEXT_2, TEXT_3, windfarbe, type Modus } from "./farben";
import { taghimmel } from "./himmel";
import { glatt, kennung, klemme, kreisPunkt, MASSE, text, z, zeichnung, zeile, zufall, type Form } from "./svg";

export interface Windwerte {
  /** km/h */
  wind: number;
  /** km/h */
  boeen: number;
  /** Richtung, aus der es weht: 0 = Nord, 90 = Ost */
  grad: number;
}

export type Windansicht = "kompass" | "windsack" | "baum";

const STILL = 1; // darunter gilt es als windstill: kein Zeiger, keine Richtung
const ORKAN = 120; // Ende des Balkens
const SCHATTEN = "#07101c";

const beschreibung = (w: Windwerte): string =>
  w.wind < STILL ? `Windstill, Böen ${Math.round(w.boeen)} km/h` : `Wind ${Math.round(w.wind)} km/h aus ${richtungLang(w.grad)}, Böen ${Math.round(w.boeen)} km/h`;

// ---------------------------------------------------------------- Kompass

/** Streifen in Windrichtung; Länge, Anzahl und Tempo hängen am Wind. Bei Windstille stehen Punkte. */
function stroemung(cx: number, cy: number, r: number, w: Windwerte, farbe: string): string {
  if (w.wind < STILL) {
    const punkte = Array.from({ length: 9 }, (_, i) => kreisPunkt(cx, cy, r * (0.55 + (i % 3) * 0.16), i * 40));
    return `<g style="fill:${TEXT_3}">${punkte.map(([x, y]) => `<circle cx="${z(x)}" cy="${z(y)}" r="1.4"/>`).join("")}</g>`;
  }
  const q = zufall(4);
  const anzahl = Math.round((13 + klemme(w.wind, 0, ORKAN) / 5) * (r > 70 ? 1.4 : 1));
  const weg = r * 2.6;
  const laenge = 9 + w.wind * 0.42;
  let streifen = "";
  for (let i = 0; i < anzahl; i++) {
    const y = -r + ((i + 0.5) / anzahl) * 2 * r + (q() - 0.5) * 5;
    const x = q() * weg - weg / 2;
    const deckung = 0.6 + q() * 0.4;
    const bauch = (q() - 0.5) * 5;
    // Doppelt gezeichnet, um den ganzen Weg versetzt: so läuft die Bewegung ohne Sprung um
    for (const dx of [0, -weg]) streifen += `<path d="M${z(x + dx)},${z(y)} q${z(laenge / 2)},${z(bauch)} ${z(laenge)},0" opacity="${z(deckung, 2)}"/>`;
  }
  return `<g transform="translate(${cx} ${cy}) rotate(${z(w.grad + 90)})"><g class="z-stroem" style="--weg:${z(weg)}px;--dauer:${z(weg / (10 + w.wind * 2.1), 2)}s" fill="none" stroke="${farbe}" stroke-width="${z(1.5 + w.wind / 60)}" stroke-linecap="round">${streifen}</g></g>`;
}

/** Scheibe mit Teilung und Zeiger am Rand. Der Zeiger steht dort, wo der Wind herkommt; bis zum Anteil `mitte` bleibt Platz für Schrift. */
function scheibe(cx: number, cy: number, r: number, w: Windwerte, modus: Modus, zeiger: number, mitte: number, buchstaben = false): string {
  const farbe = windfarbe(w.wind, modus);
  const kreis = kennung();
  const maske = kennung();
  let bild = `<defs><clipPath id="${kreis}"><circle cx="${cx}" cy="${cy}" r="${r - 1}"/></clipPath><radialGradient id="${maske}g"><stop offset="${mitte}" stop-color="#000"/><stop offset="${z(Math.min(0.9, mitte + 0.25), 2)}" stop-color="#fff"/></radialGradient><mask id="${maske}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${maske}g)"/></mask></defs><circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${FELD}"/><g clip-path="url(#${kreis})"><g mask="url(#${maske})">${stroemung(cx, cy, r, w, farbe)}</g></g>`;
  for (let k = 0; k < 36; k++) {
    const haupt = k % 9 === 0;
    if (haupt && buchstaben) continue;
    const [x1, y1] = kreisPunkt(cx, cy, r - 1.5, k * 10);
    const [x2, y2] = kreisPunkt(cx, cy, r - (haupt ? 8 : 4.5), k * 10);
    bild += `<path d="M${z(x1)},${z(y1)} L${z(x2)},${z(y2)}" stroke-width="${haupt ? 2 : 1.3}" style="stroke:${haupt ? TEXT_2 : TEXT_3}"${haupt ? "" : ' opacity=".5"'}/>`;
  }
  if (buchstaben) {
    for (const [name, grad] of [["N", 0], ["O", 90], ["S", 180], ["W", 270]] as const) {
      const [x, y] = kreisPunkt(cx, cy, r - 13, grad);
      bild += text(x, y + 5.5, name, 16, { anker: "middle", dicke: 700, farbe: name === "N" ? TEXT : TEXT_2, klasse: "z-hof" });
    }
  }
  if (w.wind >= STILL) {
    const keil = `M${z(cx - zeiger * 0.62)},${z(cy - r - 3)} Q${cx},${z(cy - r - 7)} ${z(cx + zeiger * 0.62)},${z(cy - r - 3)} L${cx},${z(cy - r + zeiger)} Z`;
    bild += `<g transform="rotate(${z(w.grad)} ${cx} ${cy})" stroke-linejoin="round"><path d="${keil}" stroke-width="5" style="fill:${FLAECHE};stroke:${FLAECHE}"/><path d="${keil}" stroke-width="1.5" fill="${farbe}" stroke="${farbe}"/></g>`;
  }
  return bild;
}

/** Balken von 0 bis Orkan: kräftig bis zum Wind, blass weiter bis zur Böe. */
function windbalken(x: number, y: number, b: number, h: number, w: Windwerte, modus: Modus): string {
  const [id, bisWind, bisBoe] = [kennung(), kennung(), kennung()];
  const bis = (kmh: number) => (klemme(kmh, 0, ORKAN) / ORKAN) * b;
  const stufen = Array.from({ length: 13 }, (_, i) => `<stop offset="${z(i / 12, 3)}" stop-color="${windfarbe(i * 10, modus)}"/>`).join("");
  const balken = (rest: string) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h / 2}" ${rest}/>`;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" x2="${x + b}" y1="0" y2="0">${stufen}</linearGradient><clipPath id="${bisWind}"><rect x="${x}" y="${y}" width="${z(Math.max(h * 0.6, bis(w.wind)))}" height="${h}"/></clipPath><clipPath id="${bisBoe}"><rect x="${x}" y="${y}" width="${z(bis(w.boeen))}" height="${h}"/></clipPath></defs>${balken(`style="fill:${FELD}"`)}<g clip-path="url(#${bisBoe})">${balken(`fill="url(#${id})" opacity=".42"`)}</g><g clip-path="url(#${bisWind})">${balken(`fill="url(#${id})"`)}</g><rect x="${z(x + bis(w.boeen) - 1.5)}" y="${y - 4}" width="3" height="${h + 8}" rx="1.5" fill="${windfarbe(w.boeen, modus)}"/>`;
}

function kompass(w: Windwerte, form: Form, modus: Modus): string {
  const wind = Math.round(w.wind);
  const boe = Math.round(w.boeen);
  const boeFarbe = windfarbe(w.boeen, modus, true);
  if (form === "bild") {
    const mitte = w.wind < STILL ? "" : text(61, 69, richtung(w.grad), 24, { anker: "middle", dicke: 700, klasse: "z-hof", fest: true });
    return scheibe(61, 61, 53, w, modus, 15, 0.42) + mitte;
  }
  if (form === "S") {
    // Bei Sturm haben Streifen und Böe dieselbe Farbe; dann steht die Böe in Textfarbe
    return scheibe(61, 61, 53, w, modus, 14, 0.55)
      + text(61, 69, wind, wind > 99 ? 33 : 38, { anker: "middle", dicke: 700, klasse: "z-hof", fest: true })
      + text(61, 86, `Böe ${boe}`, 14.5, { anker: "middle", dicke: 700, klasse: "z-hof", farbe: w.boeen >= 60 ? TEXT : boeFarbe });
  }
  if (form === "M") {
    return scheibe(61, 61, 51, w, modus, 15, 0.42)
      + (w.wind < STILL ? "" : text(61, 68, richtung(w.grad), 22, { anker: "middle", dicke: 700, klasse: "z-hof" }))
      + zeile(128, 46, [[wind, 42, { dicke: 700, farbe: windfarbe(w.wind, modus, true), fest: true }], ["km/h", 15, { farbe: TEXT_2, platz: 38 }]])
      + text(128, 68, windWortKurz(w.wind), 15.5, { dicke: 600, platz: 112 })
      + windbalken(128, 80, 108, 9, w, modus)
      + zeile(128, 111, [["Böen", 15, { farbe: TEXT_2 }], [boe, 17, { dicke: 700, farbe: boeFarbe }]]);
  }
  return scheibe(125, 101, 87, w, modus, 21, 0.42, true)
    + text(125, 113, wind, 52, { anker: "middle", dicke: 700, klasse: "z-hof", fest: true })
    + text(125, 133, "km/h", 14, { anker: "middle", farbe: TEXT_2, klasse: "z-hof" })
    + text(12, 213, windWortKurz(w.wind), 15.5, { dicke: 600, platz: 124 })
    + zeile(238, 213, [["Böen", 15, { farbe: TEXT_2 }], [boe, 18, { dicke: 700, farbe: boeFarbe }]], "end")
    + windbalken(12, 226, 226, 11, w, modus);
}

// ---------------------------------------------------------------- gemeinsame Teile der beiden Bilder

/** Dunkler Schleier, auf dem Schrift im Bild lesbar bleibt. */
const schleier = (x: number, y: number, b: number, h: number, modus: Modus): string =>
  `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="${bildfarbe(SCHATTEN, modus)}" opacity=".64"/>`;

/** Wertefeld rechts im Bild (2x1). */
function wertefeld(w: Windwerte, modus: Modus): string {
  const farbe = schriftAufBild(modus);
  return schleier(148, 0, 102, 122, modus)
    + zeile(160, 46, [[Math.round(w.wind), 40, { dicke: 700, farbe, fest: true }]])
    + text(160, 66, "km/h", 15, { farbe })
    + text(160, 89, `Böen ${Math.round(w.boeen)}`, 16, { farbe, dicke: 700, platz: 84 })
    + text(160, 110, w.wind < STILL ? "still" : `aus ${richtung(w.grad)}`, 15, { farbe, platz: 84 });
}

/** Wertefeld unten im Bild (2x2): links die große Angabe, rechts zwei Zeilen. */
function fussfeld(links: string, rechtsOben: string, rechtsUnten: string, modus: Modus): string {
  const farbe = schriftAufBild(modus);
  return schleier(0, 186, 250, 64, modus) + links
    + text(238, 212, rechtsOben, 16, { anker: "end", farbe, dicke: 700, platz: 100 })
    + text(238, 236, rechtsUnten, 15, { anker: "end", farbe, platz: 100 });
}

const wiese = (b: number, h: number, boden: number, modus: Modus): string =>
  `<path d="M0,${boden} Q${z(b * 0.4)},${boden - 9} ${b},${boden + 2} V${h} H0 Z" fill="${bildfarbe("#3f7d46", modus)}"/>`;

// ---------------------------------------------------------------- Windsack

const RINGE = 5;
const KMH_JE_RING = 5.5; // jeder Ring hebt sich bei weiteren 5,5 km/h; ab 28 steht der Sack waagerecht

// Nachts sind Himmel und Rot gleich hell, darum werden die roten Ringe dort dunkel
const ringfarbe = (weiss: boolean, modus: Modus): string => bildfarbe(weiss ? "#ffffff" : modus === "nacht" ? "#1c0c0a" : "#f0442f", modus);

function sack(mx: number, my: number, k: number, w: Windwerte, modus: Modus): string {
  let x = mx + 3;
  let y = my;
  let teile = "";
  for (let s = 0; s < RINGE; s++) {
    const voll = klemme((w.wind - s * KMH_JE_RING) / KMH_JE_RING, 0, 1);
    const winkel = ((84 - 82 * voll) * Math.PI) / 180;
    const r1 = (9.6 - s * 1.05) * k * (0.62 + 0.38 * voll);
    const r2 = (9.6 - (s + 1) * 1.05) * k * (0.62 + 0.38 * voll);
    const nx = x + Math.cos(winkel) * 15.5 * k;
    const ny = y + Math.sin(winkel) * 15.5 * k;
    const px = -Math.sin(winkel);
    const py = Math.cos(winkel);
    teile += `<path d="M${z(x + px * r1)},${z(y + py * r1)} L${z(nx + px * r2)},${z(ny + py * r2)} L${z(nx - px * r2)},${z(ny - py * r2)} L${z(x - px * r1)},${z(y - py * r1)} Z" fill="${ringfarbe(s % 2 === 1, modus)}"/>`;
    x = nx;
    y = ny;
  }
  const oeffnung = 9.6 * k * (0.62 + 0.38 * klemme(w.wind / KMH_JE_RING, 0, 1));
  return `<g class="z-wiegen" style="transform-origin:${mx + 3}px ${my}px;--ausschlag:${z(klemme(1 + w.boeen / 28, 1, 5))}deg;--dauer:${z(klemme(2.4 - w.wind / 32, 0.28, 2.4), 2)}s">${teile}<ellipse cx="${mx + 4}" cy="${my}" rx="${z(2.6 * k)}" ry="${z(oeffnung)}" fill="${bildfarbe("#8f1d10", modus)}"/></g>`;
}

function halme(b: number, boden: number, w: Windwerte, modus: Modus): string {
  const q = zufall(8);
  const neigung = klemme(w.wind, 0, 90) * 0.13;
  const striche = Array.from({ length: Math.round(b / 7) }, (_, n) => {
    const x = n * 7 + q() * 5;
    const l = 6 + q() * 6;
    return `<path d="M${z(x)},${boden + 3} q${z(neigung * 0.3)},${z(-l * 0.6)} ${z(neigung)},${z(-l + neigung * 0.35)}"/>`;
  });
  return `<g class="z-halme" stroke="${bildfarbe("#6db45c", modus)}" stroke-width="1.6" stroke-linecap="round" fill="none" style="transform-origin:0 ${boden + 3}px;--dauer:${z(klemme(2.6 - w.wind / 40, 0.35, 2.6), 2)}s">${striche.join("")}</g>`;
}

function windsack(w: Windwerte, form: Form, modus: Modus): string {
  const [b, h] = MASSE[form];
  const { mx, my, k, boden } = { bild: { mx: 24, my: 27, k: 1.05, boden: 106 }, S: { mx: 24, my: 19, k: 0.84, boden: 106 }, M: { mx: 40, my: 21, k: 1.02, boden: 106 }, L: { mx: 58, my: 40, k: 1.9, boden: 182 } }[form];
  const farbe = schriftAufBild(modus);
  let bild = taghimmel(b, h, 45, w.wind, modus) + wiese(b, h, boden, modus) + halme(b, boden, w, modus);
  bild += `<path d="M${mx},${z(my - 6 * k)} V${boden + 2}" stroke="${bildfarbe("#e8edf2", modus)}" stroke-width="${z(3.2 + k * 0.6)}" stroke-linecap="round"/><circle cx="${mx}" cy="${z(my - 8 * k)}" r="${z(3 + k * 0.7)}" fill="${bildfarbe("#ffffff", modus)}"/>`;
  bild += sack(mx, my, k, w, modus);
  if (form === "bild") return bild;
  if (form === "M") return bild + wertefeld(w, modus);
  const wind = Math.round(w.wind);
  if (form === "S") {
    const platz = 100 - String(wind).length * 16;
    return bild + schleier(0, 84, 122, 38, modus)
      + zeile(10, 112, [[wind, 28, { dicke: 700, farbe, fest: true }], [`Böe ${Math.round(w.boeen)}`, 14, { dicke: 600, farbe, platz }]]);
  }
  return bild + fussfeld(zeile(12, 236, [[wind, 48, { dicke: 700, farbe, fest: true }], ["km/h", 16, { farbe }]]), `Böen ${Math.round(w.boeen)}`, w.wind < STILL ? "still" : `aus ${richtungLang(w.grad)}`, modus);
}

// ---------------------------------------------------------------- Baum

// Krone aus neun Büscheln: Lage zur Astspitze und Halbmesser. Bei Orkan reißt es die letzten weg.
const KRONE = [[0, 0, 19], [-15, 7, 13], [15, 6, 14], [-8, -12, 13], [9, -13, 14], [0, 12, 13], [-18, -3, 9], [20, -4, 10], [2, -21, 9]];
const LAUB = ["#4f9a4a", "#438b42", "#62ad56"];
const FUSS_X = 50;
const FUSS_Y = 100;

/** Baum im Feld 100x100, Stamm unten in der Mitte; Biegung, Krone und Blätter nach dem Wind. */
function baumbild(w: Windwerte, modus: Modus): string {
  const k = klemme(w.wind / 118, 0, 1);
  const q = zufall(6);
  const biegung = k ** 0.8 * 40;
  const [sx, sy] = [FUSS_X + biegung, 44 + k * 16];
  const dichte = 1 - glatt(w.wind, 80, 125) * 0.72;
  let bild = `<g class="z-wiegen" style="transform-origin:${FUSS_X}px ${FUSS_Y}px;--ausschlag:${z(0.5 + k * 3.5)}deg;--dauer:${z(3 - k * 2.5, 2)}s"><path d="M${FUSS_X - 5},${FUSS_Y} Q${z(FUSS_X - 2 + biegung * 0.1)},70 ${z(sx)},${z(sy)} Q${z(FUSS_X + 5 + biegung * 0.18)},72 ${FUSS_X + 5},${FUSS_Y} Z" fill="${bildfarbe("#6b4a2f", modus)}"/>`;
  KRONE.forEach(([dx, dy, r], n) => {
    if (n / KRONE.length > dichte) return;
    const hoch = (12 - dy) / 33;
    const x = sx + dx * (1 + k * 0.35) + hoch * k * 11;
    const y = sy + dy * (1 - k * 0.38) + hoch * k * 7;
    bild += `<ellipse cx="${z(x)}" cy="${z(y)}" rx="${z(r * (1 + k * 0.3))}" ry="${z(r * (1 - k * 0.32))}" fill="${bildfarbe(LAUB[n % LAUB.length], modus)}"/>`;
  });
  bild += "</g>";
  const staerke = beaufort(w.wind);
  if (staerke < 5) return bild;
  const blaetter = Array.from({ length: (staerke - 4) * 2 }, () => `<ellipse style="--versatz:${z(q(), 2)}" cx="${z(FUSS_X + 18 + q() * 30)}" cy="${z(30 + q() * 55)}" rx="3" ry="1.6"/>`);
  return `${bild}<g class="z-blaetter" fill="${bildfarbe("#8fd06a", modus)}" style="--dauer:${z(2.6 - k * 1.7, 2)}s">${blaetter.join("")}</g>`;
}

/** Windstärke in der Ecke. */
const marke = (x: number, y: number, r: number, staerke: number, modus: Modus): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${bildfarbe(SCHATTEN, modus)}" opacity=".62"/>` + text(x, y + r * 0.42, staerke, r * 1.22, { anker: "middle", dicke: 700, farbe: schriftAufBild(modus), fest: true });

function baum(w: Windwerte, form: Form, modus: Modus): string {
  const [b, h] = MASSE[form];
  const staerke = beaufort(w.wind);
  const farbe = schriftAufBild(modus);
  const wort = windWortKurz(w.wind);
  const wolken = 30 + klemme(w.wind / 118, 0, 1) * 70;
  const gross = form === "L";
  const bild = taghimmel(b, h, wolken, w.wind, modus) + wiese(b, h, gross ? 182 : 101, modus);
  if (gross) {
    return bild + `<g transform="translate(8 2) scale(1.8)">${baumbild(w, modus)}</g>` + marke(226, 26, 17, staerke, modus)
      + fussfeld(text(12, 226, wort, 22, { dicke: 700, farbe, platz: 128 }), `${Math.round(w.wind)} km/h`, `Böen ${Math.round(w.boeen)}`, modus);
  }
  const wortfeld = (breite: number) => schleier(0, 94, breite, 28, modus) + text(9, 114, wort, 15, { dicke: 700, farbe, platz: breite - 14 });
  if (form === "M") return bild + baumbild(w, modus) + wertefeld(w, modus) + wortfeld(148) + marke(130, 18, 13, staerke, modus);
  if (form === "bild") return bild + `<g transform="translate(-3 -8) scale(1.1)">${baumbild(w, modus)}</g>` + marke(104, 18, 13, staerke, modus);
  return bild + baumbild(w, modus) + wortfeld(122) + marke(104, 18, 13, staerke, modus);
}

const ANSICHTEN: Record<Windansicht, (w: Windwerte, form: Form, modus: Modus) => string> = { kompass, windsack, baum };

/** Zeichnet den Wind in der gewählten Ansicht. */
export function zeichneWind(ansicht: Windansicht, w: Windwerte, form: Form, modus: Modus): string {
  const [b, h] = MASSE[form];
  return zeichnung(b, h, ANSICHTEN[ansicht](w, form, modus), beschreibung(w));
}
