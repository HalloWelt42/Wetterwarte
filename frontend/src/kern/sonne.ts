// Stand der Sonne, gerechnet aus Ort und Zeit (Näherung nach NOAA). Gemeinsam für Zeichnungen und Blätter.
const RAD = Math.PI / 180;

const jahreswinkel = (tagImJahr: number): number => ((2 * Math.PI) / 365) * tagImJahr;

/** Deklination der Sonne in Grad; tagImJahr zählt ab 0 am 1. Januar. */
export function deklination(tagImJahr: number): number {
  const g = jahreswinkel(tagImJahr);
  const d =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  return d / RAD;
}

/** Abweichung der wahren von der mittleren Sonnenzeit in Minuten. */
function zeitgleichung(tagImJahr: number): number {
  const g = jahreswinkel(tagImJahr);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}

/** Höhe der Sonne über dem Horizont in Grad, nachts negativ. */
export function sonnenhoehe(zeit: Date, breite: number, laenge: number): number {
  const tag = (zeit.getTime() - Date.UTC(zeit.getUTCFullYear(), 0, 1)) / 86_400_000;
  const minuten = zeit.getUTCHours() * 60 + zeit.getUTCMinutes() + laenge * 4 + zeitgleichung(tag);
  const stundenwinkel = (minuten / 4 - 180) * RAD;
  const d = deklination(tag) * RAD;
  return Math.asin(Math.sin(breite * RAD) * Math.sin(d) + Math.cos(breite * RAD) * Math.cos(d) * Math.cos(stundenwinkel)) / RAD;
}
