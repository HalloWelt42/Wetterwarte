// Globale Uhr: aktualisiert sich sekuendlich, geteilt von zeitabhaengigen Kacheln
// (z.B. Sonnenstand "Jetzt"). Eine Instanz statt einem Timer je Kachel.
const BILDSCHRITT_MS = 5 * 60_000;

/** Beginn des laufenden Bildschritts in ms. */
const bildzeit = (): number => Math.floor(Date.now() / BILDSCHRITT_MS) * BILDSCHRITT_MS;

/** bildzeit rückt nur alle fünf Minuten weiter: für Zeichnungen, deren Bewegung sonst jede Sekunde neu begänne. */
export const uhr = $state<{ jetzt: Date; bildzeit: number }>({ jetzt: new Date(), bildzeit: bildzeit() });

setInterval(() => {
  uhr.jetzt = new Date();
  uhr.bildzeit = bildzeit();
}, 1000);
