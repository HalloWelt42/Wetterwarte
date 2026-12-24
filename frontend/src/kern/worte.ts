// Messwerte in kurzen Worten, für Kacheln und Blätter gleich. Grenzen nach den üblichen Faustregeln.

/** Zur gerundeten Zahl, so wie sie dasteht. */
export function uvWort(genau: number): string {
  const uv = Math.round(genau);
  if (uv < 3) return "gering";
  if (uv < 6) return "mäßig";
  if (uv < 8) return "hoch";
  if (uv < 11) return "sehr hoch";
  return "extrem";
}

/** DWD-Pollenstufe 0 bis 3 (halbe Schritte) in Worten. */
export function pollenWort(stufe: number): string {
  if (stufe < 0) return "keine Angabe";
  if (stufe < 0.5) return "keine";
  if (stufe < 1) return "kaum";
  if (stufe < 1.5) return "gering";
  if (stufe < 2) return "gering bis mittel";
  if (stufe < 2.5) return "mittel";
  if (stufe < 3) return "mittel bis hoch";
  return "hoch";
}

/** Kurzes Wort für enge Kacheln (die Zwischenstufen in einem Wort). */
export function pollenWortKurz(stufe: number): string {
  if (stufe < 0) return "keine Angabe";
  if (stufe < 0.5) return "keine";
  if (stufe < 1) return "kaum";
  if (stufe < 1.5) return "gering";
  if (stufe < 2) return "mäßig";
  if (stufe < 2.5) return "mittel";
  if (stufe < 3) return "stark";
  return "hoch";
}

export function feuchteWort(prozent: number): string {
  if (prozent < 30) return "sehr trocken";
  if (prozent < 45) return "trocken";
  if (prozent < 70) return "angenehm";
  if (prozent < 90) return "feucht";
  return "sehr feucht";
}

/** Taupunkt in Worten. Die Schwüle-Stufen gelten erst ab 10 °C Taupunkt; darunter sagt der Abstand zur
 *  Temperatur mehr: bei 0 °C und 91 % Feuchte liegt der Taupunkt bei -1 °C, und die Luft ist nahe der
 *  Sättigung, nicht trocken. */
export function taupunktWort(taupunkt: number, temp: number): string {
  if (taupunkt < 10) {
    const abstand = temp - taupunkt;
    if (abstand < 2.5) return "Nebel möglich";
    if (abstand > 15) return "trockene Luft";
    return "nicht schwül";
  }
  if (taupunkt < 16) return "angenehm";
  if (taupunkt < 19) return "leicht schwül";
  if (taupunkt < 22) return "schwül";
  return "drückend schwül";
}

export function sichtWort(km: number): string {
  if (km < 1) return "Nebel";
  if (km < 5) return "dunstig";
  if (km < 10) return "mäßige Sicht";
  return "gute Sicht";
}

/** Bewölkung nach Achteln (0 wolkenlos, 1 bis 2 heiter, 3 bis 5 wolkig, 6 bis 7 stark bewölkt, 8 bedeckt). */
export function bewoelkungWort(prozent: number): string {
  const achtel = Math.round((prozent / 100) * 8);
  if (achtel === 0) return "wolkenlos";
  if (achtel <= 2) return "heiter";
  if (achtel <= 5) return "wolkig";
  if (achtel <= 7) return "stark bewölkt";
  return "bedeckt";
}
