// Himmel am Tag als Hintergrund: Farbe, Sonne und Wolken nach der Bewölkung, die Wolken ziehen mit dem Wind.
import { bildfarbe, mische, type Modus } from "./farben";
import { kennung, klemme, verlauf, z, zufall } from "./svg";

const WOLKENFORM = [
  "M22,56 C8,56 2,47 2,39 C2,30 9,23 18,22 C20,10 30,2 43,2 C54,2 62,8 66,17 C69,15 72,14 76,14 C86,14 93,21 94,30 C97,32 98,36 98,41 C98,50 91,56 82,56 Z",
  "M14,52 C5,52 1,46 1,40 C1,33 7,28 14,29 C17,19 26,15 35,18 C40,8 56,5 65,16 C74,11 86,17 87,28 C95,29 99,35 99,41 C99,48 94,52 86,52 Z",
];
const WOLKE_OBEN = "#ffffff";
const WOLKE_UNTEN = "#c3d3e2";

function wolke(x: number, y: number, breite: number, oben: string, unten: string, form: number, modus: Modus): string {
  const id = kennung();
  return `<defs>${verlauf(id, bildfarbe(oben, modus), bildfarbe(unten, modus))}</defs><path d="${WOLKENFORM[form]}" transform="translate(${z(x)} ${z(y)}) scale(${z(breite / 100, 3)})" fill="url(#${id})"/>`;
}

function sonne(x: number, y: number, r: number, modus: Modus): string {
  const id = kennung();
  const schein = bildfarbe("#ffe27a", modus);
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${schein}" stop-opacity=".75"/><stop offset=".45" stop-color="${schein}" stop-opacity=".22"/><stop offset="1" stop-color="${schein}" stop-opacity="0"/></radialGradient></defs><circle cx="${z(x)}" cy="${z(y)}" r="${z(r * 3)}" fill="url(#${id})"/><circle cx="${z(x)}" cy="${z(y)}" r="${z(r)}" fill="${bildfarbe("#fff3b8", modus)}"/>`;
}

/** Taghimmel; wolken in Prozent, wind in km/h. */
export function taghimmel(b: number, h: number, wolken: number, wind: number, modus: Modus): string {
  const dicht = klemme((wolken - 55) / 45, 0, 1);
  const oben = mische("#2a78d2", "#66788a", dicht * 0.88);
  const unten = mische("#9bcdf3", "#a9b7c4", dicht * 0.88);
  const kante = Math.min(b, h);
  const id = kennung();
  const q = zufall(11);
  let bild = `<defs>${verlauf(id, bildfarbe(oben, modus), bildfarbe(unten, modus))}</defs><rect width="${b}" height="${h}" fill="url(#${id})"/>`;
  if (wolken < 92) bild += sonne(b * 0.76, h * 0.364, kante * 0.125, modus);
  if (dicht > 0.2) {
    let decke = "";
    for (let i = -1; i < b / 62; i++) {
      decke += wolke(i * 62 - 14 + q() * 12, -34 - q() * 10, 118, mische(WOLKE_OBEN, oben, 0.35), mische(WOLKE_UNTEN, oben, 0.25), i & 1, modus);
    }
    bild += `<g opacity="${z(dicht, 2)}">${decke}</g>`;
  }
  const anzahl = Math.round((wolken / 100) * 7);
  const dauer = klemme(60 - (wind || 10) * 0.6, 8, 60);
  for (let i = 0; i < anzahl; i++) {
    const tiefe = 0.55 + (i / Math.max(1, anzahl)) * 0.45;
    const breite = kante * (0.38 + tiefe * 0.34);
    const x = b * (0.98 - ((i * 0.37) % 1) * 0.86) - breite * 0.62;
    const y = h * (0.07 + ((i * 0.23) % 0.34));
    bild += `<g class="z-zieh" style="--dauer:${z(dauer * (1.5 - tiefe))}s;--weg:${z(6 + tiefe * 10)}px">${wolke(x, y, breite, mische(WOLKE_OBEN, oben, (1 - tiefe) * 0.5), mische(WOLKE_UNTEN, oben, (1 - tiefe) * 0.4), i % 2, modus)}</g>`;
  }
  return bild;
}
