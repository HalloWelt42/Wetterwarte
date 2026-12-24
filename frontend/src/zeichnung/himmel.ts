// Der Himmel als Bild des Wetters: Tageszeit, Bewölkung, Regen, Schnee, Nebel und Blitz aus Werten.
import { bildfarbe, mische, type Modus } from "./farben";
import { mondbild } from "./mond";
import { glatt, kennung, klemme, liegtIn, verlauf, z, zufall, type Freifeld } from "./svg";

export interface Himmelswerte {
  /** Höhe der Sonne in Grad, nachts negativ. */
  hoehe: number;
  /** Bewölkung in Prozent. */
  wolken: number;
  /** Wind in km/h; er zieht die Wolken und stellt den Regen schräg. */
  wind: number;
  /** Regen und Schnee in mm je Stunde. */
  regen?: number;
  schnee?: number;
  /** Nebel von 0 bis 1. */
  nebel?: number;
  blitz?: boolean;
  /** Mondphase, siehe mond.ts. */
  mond?: number;
  /** Wo Sonne, Mond und Blitz stehen, von 0 links bis 1 rechts. */
  gestirn?: number;
  /** Wie tief sie höchstens stehen, von 0 oben bis 1 unten; darunter steht Schrift. */
  tiefste?: number;
  /** Hier steht Schrift: Regen, Schnee und Sterne lassen sie frei. */
  frei?: Freifeld[];
}

const WOLKENFORM = [
  "M22,56 C8,56 2,47 2,39 C2,30 9,23 18,22 C20,10 30,2 43,2 C54,2 62,8 66,17 C69,15 72,14 76,14 C86,14 93,21 94,30 C97,32 98,36 98,41 C98,50 91,56 82,56 Z",
  "M14,52 C5,52 1,46 1,40 C1,33 7,28 14,29 C17,19 26,15 35,18 C40,8 56,5 65,16 C74,11 86,17 87,28 C95,29 99,35 99,41 C99,48 94,52 86,52 Z",
];
const HOECHSTENS_TROPFEN = 110;
const DUNKEL = "#07101c";
const GESTIRN = 0.76;

/** Eine Wolke: linke obere Ecke, Breite, Farben oben und unten. */
export function wolke(x: number, y: number, breite: number, oben: string, unten: string, form: number, modus: Modus): string {
  const id = kennung();
  return `<defs>${verlauf(id, bildfarbe(oben, modus), bildfarbe(unten, modus))}</defs><path d="${WOLKENFORM[form]}" transform="translate(${z(x)} ${z(y)}) scale(${z(breite / 100, 3)})" fill="url(#${id})"/>`;
}

export function sonne(x: number, y: number, r: number, tief: number, modus: Modus): string {
  const id = kennung();
  const schein = bildfarbe(mische("#ffe27a", "#ff7a3a", tief), modus);
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${schein}" stop-opacity=".75"/><stop offset=".45" stop-color="${schein}" stop-opacity=".22"/><stop offset="1" stop-color="${schein}" stop-opacity="0"/></radialGradient></defs><circle cx="${z(x)}" cy="${z(y)}" r="${z(r * 3)}" fill="url(#${id})"/><circle cx="${z(x)}" cy="${z(y)}" r="${z(r)}" fill="${bildfarbe(mische("#fff3b8", "#ffb35a", tief), modus)}"/>`;
}

export function sterne(b: number, h: number, anzahl: number, modus: Modus, frei: Freifeld[] = []): string {
  const q = zufall(5);
  const punkte = Array.from({ length: anzahl }, () => {
    const [x, y, r, deckung] = [q() * b, q() * h * 0.7, 0.5 + q() * 0.8, 0.35 + q() * 0.6];
    return liegtIn(x, y, frei) ? "" : `<circle cx="${z(x)}" cy="${z(y)}" r="${z(r)}" opacity="${z(deckung, 2)}"/>`;
  });
  return `<g fill="${bildfarbe("#ffffff", modus)}">${punkte.join("")}</g>`;
}

/** Lässt aus einem bewegten Bild die Felder mit Schrift aus. */
function ausgespart(b: number, h: number, bild: string, frei: Freifeld[]): string {
  if (!frei.length || !bild) return bild;
  const id = kennung();
  // Jedes Feld einzeln beschneiden: überlappende Felder in einem Pfad würden sich gegenseitig aufheben
  const beschnitte = frei.map(([x, y, fb, fh], i) => `<clipPath id="${id}-${i}"><path clip-rule="evenodd" d="M0,0 H${z(b)} V${z(h)} H0 Z M${z(x)},${z(y)} h${z(fb)} v${z(fh)} h${z(-fb)} Z"/></clipPath>`);
  return `<defs>${beschnitte.join("")}</defs>${frei.map((_, i) => `<g clip-path="url(#${id}-${i})">`).join("")}${bild}${"</g>".repeat(frei.length)}`;
}

/** Regen oder Schnee ab y0. Alles hängt in einer Gruppe, die endlos durchläuft: eine Bewegung statt hunderter. */
export function fallend(b: number, h: number, mmh: number, art: "regen" | "schnee", schraeg: number, modus: Modus, y0 = 0): string {
  if (mmh <= 0) return "";
  const q = zufall(3);
  const hoehe = h - y0;
  const stark = klemme(Math.log1p(mmh) / Math.log(41), 0.12, 1);
  const schnee = art === "schnee";
  const anzahl = Math.min(HOECHSTENS_TROPFEN, Math.round((schnee ? 44 : 74) * stark * Math.pow((b * hoehe) / 30_000, 0.72) + 4));
  let teile = "";
  for (let i = 0; i < anzahl; i++) {
    const x = q() * (b + schraeg * 2) - schraeg;
    const y = q() * hoehe;
    const tiefe = 0.45 + q() * 0.55;
    const laenge = (5 + stark * 15) * tiefe;
    // Jedes Teil doppelt, einmal eine Höhe tiefer: so läuft die Gruppe ohne Naht durch
    for (const [px, py] of [[x, y], [x + schraeg, y + hoehe]]) {
      teile += schnee
        ? `<circle cx="${z(px)}" cy="${z(py)}" r="${z(1.1 + tiefe * 1.7)}" opacity="${z(0.4 + tiefe * 0.6, 2)}"/>`
        : `<path d="M${z(px)},${z(py)} l${z((schraeg / hoehe) * laenge)},${z(laenge)}" opacity="${z(0.35 + tiefe * 0.6, 2)}"/>`;
    }
  }
  const dauer = (schnee ? 7 - stark * 2.5 : 1.5 - stark * 0.75) * (hoehe / 122);
  const stil = schnee ? `fill="${bildfarbe("#ffffff", modus)}"` : `stroke="${bildfarbe("#cfe6ff", modus)}" stroke-width="${z(1 + stark * 0.9)}" stroke-linecap="round"`;
  return `<g transform="translate(0 ${z(y0)})"><g ${stil} class="z-fall" style="--fx:${z(-schraeg)}px;--fy:${z(-hoehe)}px;--dauer:${z(dauer, 2)}s">${teile}</g></g>`;
}

function nebelbaenke(b: number, h: number, dichte: number, tag: number, modus: Modus): string {
  const farbe = bildfarbe(mische("#4b5764", "#e3e9ee", tag), modus);
  const baenke = Array.from({ length: 5 }, (_, i) =>
    `<rect class="z-zieh" style="--dauer:${16 + i * 5}s;--weg:${12 + i * 4}px" x="${-40 + (i % 2) * 20}" y="${z(h * (0.2 + i * 0.16))}" width="${z(b + 80)}" height="${z(h * 0.13)}" rx="${z(h * 0.065)}" fill="${farbe}" opacity="${z(dichte * (0.16 + i * 0.05), 2)}"/>`);
  return `<rect width="${z(b)}" height="${z(h)}" fill="${farbe}" opacity="${z(dichte * 0.68, 2)}"/>${baenke.join("")}`;
}

function blitzbild(x: number, h: number, k: number, modus: Modus): string {
  return `<path class="z-blitz" d="M${z(x)},${z(h * 0.26)} l${z(-k * 0.1)},${z(k * 0.21)} h${z(k * 0.075)} l${z(-k * 0.07)},${z(k * 0.2)} l${z(k * 0.19)},${z(-k * 0.27)} h${z(-k * 0.085)} l${z(k * 0.07)},${z(-k * 0.14)} z" fill="${bildfarbe("#ffe14a", modus)}"/>`;
}

export function himmel(b: number, h: number, o: Himmelswerte, modus: Modus): string {
  const { regen = 0, schnee = 0, nebel = 0, gestirn = GESTIRN, tiefste = 1, frei = [] } = o;
  const tag = glatt(o.hoehe, -8, 6);
  const abend = tag * (1 - glatt(o.hoehe, 4, 20));
  const dicht = klemme((o.wolken - 55) / 45, 0, 1);
  const nass = klemme(Math.log1p(regen * 1.2) / 3.2, 0, 1);
  let oben = mische(mische("#040a1c", "#2a78d2", tag), "#4a5f9c", abend * 0.7);
  let unten = mische(mische("#1a2f55", "#9bcdf3", tag), "#ffb469", abend * 0.85);
  oben = mische(mische(oben, mische("#0c1017", "#66788a", tag), dicht * 0.88), "#141b26", nass * 0.55);
  unten = mische(mische(unten, mische("#262f3b", "#a9b7c4", tag), dicht * 0.88), "#3f4d5e", nass * 0.55);

  const id = kennung();
  const kante = Math.min(b, h);
  const breiter = klemme(b / 250, 1, 1.35);
  const q = zufall(11);
  let bild = `<defs>${verlauf(id, bildfarbe(oben, modus), bildfarbe(unten, modus))}</defs><rect width="${z(b)}" height="${z(h)}" fill="url(#${id})"/>`;
  if (tag < 0.35) bild += sterne(b, h, Math.round((1 - o.wolken / 100) * ((b * h) / 900)), modus, frei);
  if (o.wolken < 92 && nebel <= 0.6) {
    const hoch = h * Math.min(tiefste, o.hoehe > 0 ? 0.52 - Math.min(0.24, o.hoehe / 160) : 0.26);
    bild += o.hoehe > -3 ? sonne(b * gestirn, hoch, kante * 0.125, abend, modus) : mondbild(b * gestirn, hoch, kante * 0.12, o.mond ?? 0.5, modus);
  }

  // Je mehr Bedeckung, desto mehr und breitere Wolken; bei dichter Decke zusätzlich ein Band am oberen Rand
  const hell = mische(mische("#5a6b80", "#ffffff", tag), "#59687a", nass * 0.8);
  const schatten = mische(mische("#273242", "#c3d3e2", tag), "#2c3644", nass * 0.8);
  if (dicht > 0.2) {
    let decke = "";
    for (let i = -1; i < b / 62; i++) decke += wolke(i * 62 - 14 + q() * 12, -34 - q() * 10, 118, mische(hell, oben, 0.35), mische(schatten, oben, 0.25), i & 1, modus);
    bild += `<g opacity="${z(dicht, 2)}">${decke}</g>`;
  }
  const anzahl = Math.round((o.wolken / 100) * 7);
  const dauer = klemme(60 - (o.wind || 10) * 0.6, 8, 60);
  for (let i = 0; i < anzahl; i++) {
    const tiefe = 0.55 + (i / Math.max(1, anzahl)) * 0.45;
    const breite = kante * (0.38 + tiefe * 0.34) * breiter;
    const x = b * (0.98 - ((i * 0.37) % 1) * 0.86) - breite * 0.62;
    const y = h * (0.07 + ((i * 0.23) % 0.34));
    bild += `<g class="z-zieh" style="--dauer:${z(dauer * (1.5 - tiefe))}s;--weg:${z(6 + tiefe * 10)}px">${wolke(x, y, breite, mische(hell, oben, (1 - tiefe) * 0.5), mische(schatten, oben, (1 - tiefe) * 0.4), i % 2, modus)}</g>`;
  }

  const schraeg = klemme(o.wind * 0.55, 0, 60);
  bild += ausgespart(b, h, schnee > 0 ? fallend(b, h, schnee, "schnee", schraeg * 0.7, modus) : fallend(b, h, regen, "regen", schraeg, modus), frei);
  if (nebel > 0) bild += nebelbaenke(b, h, nebel, tag, modus);
  if (o.blitz) bild += blitzbild(b * (gestirn - 0.1), h, kante, modus);
  return bild;
}

/** Dunkler Schleier über dem ganzen Bild, damit helle Schrift überall lesbar ist; oben nur, wenn dort ein Titel steht. */
export function schleierBild(b: number, h: number, mitTitel: boolean, modus: Modus): string {
  const id = kennung();
  const farbe = bildfarbe(DUNKEL, modus);
  const mehr = modus === "nacht" ? 0.22 : 0; // rote Schrift auf rotem Grund braucht mehr Abstand
  const stufen = [[0, (mitTitel ? 0.42 : 0.14) + mehr], [0.35, 0.3 + mehr], [1, 0.66 + mehr]].map(([p, d]) => `<stop offset="${p}" stop-color="${farbe}" stop-opacity="${z(d, 2)}"/>`);
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stufen.join("")}</linearGradient></defs><rect width="${z(b)}" height="${z(h)}" fill="url(#${id})"/>`;
}

/** Taghimmel als Hintergrund für Windsack und Baum. */
export const taghimmel = (b: number, h: number, wolken: number, wind: number, modus: Modus): string => himmel(b, h, { hoehe: 25, wolken, wind }, modus);
