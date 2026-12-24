// Jetzt: das Wetter als Himmel, darauf Temperatur, Zustand und Werte. Passt sich jeder Breite und Höhe an.
import { bildfarbe, schriftAufBild, type Modus } from "./farben";
import { himmel, schleierBild, type Himmelswerte } from "./himmel";
import { absatz, freifeld, klemme, text, umbruch, zeichnung, zeile, type Freifeld } from "./svg";

export interface Kennwert {
  name: string;
  wert: string;
}

export interface Jetztwerte {
  temp: string;
  wort: string;
  himmel: Himmelswerte;
  /** Nach Wichtigkeit; was nicht passt, fällt von hinten weg. */
  werte: Kennwert[];
}

const RAND = 14;
const ZEILE = 42;
const SPALTE = 74;
const TEMP_MIN = 52;
const TEMP_MAX = 104;
const DANEBEN_AB = 220; // Breite
const TIEFSTE = 0.3; // darunter stehen Zustand und Werte

/** titelhoehe: Platz, den oben ein Titel der Kachel belegt (0 = keiner). */
export function zeichneJetzt(w: Jetztwerte, b: number, h: number, modus: Modus, titelhoehe = 0): string {
  const farbe = schriftAufBild(modus);
  const leise = modus === "nacht" ? farbe : bildfarbe("#e4edf6", modus);
  const klein = h < 180 || b < 160;
  // Stehen die Werte rechts daneben, rücken Sonne und Mond in die Lücke zur Mitte
  const gestirn = klein && b >= DANEBEN_AB ? 0.55 : undefined;
  // Der Himmel kommt zuletzt dazu: Regen und Sterne lassen die Schrift frei
  const mitHimmel = (schrift: string, frei: Freifeld[]) =>
    zeichnung(b, h, himmel(b, h, { ...w.himmel, gestirn, tiefste: klein ? undefined : TIEFSTE, frei }, modus) + schleierBild(b, h, titelhoehe > 0, modus) + schrift, `${w.temp}, ${w.wort}`);
  let bild = "";
  const frei: Freifeld[] = [];
  // Zahl groß, Einheit klein: so stehen alle Zahlen in derselben Größe
  const kennwert = (k: Kennwert, x: number, y: number, platz: number) => {
    const [zahl, einheit] = k.wert.split(" ");
    frei.push([x - 4, y - 36, Math.min(platz, 62) + 4, 42]);
    return text(x, y - 21, k.name, 14, { farbe: leise, platz })
      + zeile(x, y, [[zahl, 18, { farbe, dicke: 700, platz }], ...(einheit ? [[einheit, 13.5, { farbe: leise }] as [string, number, object]] : [])]);
  };

  if (klein) {
    // Klein oder flach: Temperatur und Zustand links, in breiten Kacheln die Werte rechts daneben
    const daneben = b >= DANEBEN_AB;
    const platz = daneben ? b * 0.46 : b - 22;
    const wort = umbruch(w.wort, platz, 15, h - titelhoehe >= 90 ? 2 : 1);
    const fuss = h - 21 - wort.length * 17.5;
    const g = klemme(fuss - titelhoehe - 6, 30, b < 180 ? 54 : 66);
    frei.push(freifeld(11, fuss, w.temp, g), ...wort.map((t, i) => freifeld(12, h - 14 - (wort.length - 1 - i) * 17.5, t, 15)));
    bild += text(11, fuss, w.temp, g, { farbe, dicke: 700, fest: true, platz: daneben ? b - 136 : platz }) + absatz(12, h - 14, wort, 15, { farbe, dicke: 600, platz });
    if (daneben) {
      const anzahl = Math.min(3, w.werte.length, Math.floor((h - titelhoehe - 10) / 32));
      for (let i = 0; i < anzahl; i++) {
        const y = h - 14 - (anzahl - 1 - i) * 32;
        frei.push([b * 0.7 - 66, y - 18, b * 0.3 + 58, 24]);
        bild += text(b - 62, y, w.werte[i].name, 14, { farbe: leise, anker: "end", platz: b * 0.3 }) + text(b - 12, y, w.werte[i].wert, 18, { farbe, dicke: 700, anker: "end", platz: 46 });
      }
    }
    return mitHimmel(bild, frei);
  }

  const spalten = Math.max(1, Math.min(w.werte.length, Math.floor((b - 2 * RAND) / SPALTE)));
  const hoehe = h - titelhoehe - 46; // Zustand und Ränder
  let zeilen = Math.ceil(w.werte.length / spalten);
  while (zeilen > 1 && hoehe - zeilen * ZEILE < TEMP_MIN) zeilen--;
  const g = klemme(hoehe - zeilen * ZEILE, TEMP_MIN, TEMP_MAX);
  const fuss = h - 14 - (zeilen - 1) * ZEILE;
  const breite = (b - 2 * RAND) / spalten;
  frei.push(freifeld(RAND - 2, fuss - 70, w.temp, g), freifeld(RAND, fuss - 44, w.wort, 20));
  bild += text(RAND - 2, fuss - 70, w.temp, g, { farbe, dicke: 700, fest: true }) + text(RAND, fuss - 44, w.wort, 20, { farbe, dicke: 600, platz: b - 2 * RAND });
  w.werte.slice(0, spalten * zeilen).forEach((k, i) => {
    bild += kennwert(k, RAND + (i % spalten) * breite, fuss + Math.floor(i / spalten) * ZEILE, breite - 8);
  });
  return mitHimmel(bild, frei);
}
