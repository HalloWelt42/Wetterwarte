// Farben der Wolkenkarte, eine Wahrheit für Karten und Kacheln. Wolken sind weiß, darum liegen Land und Meer dunkler
// als auf einer gewöhnlichen Karte.
export interface Kartenfarben {
  meer: string;
  land: string;
  linie: string;
}

export const KARTE_DUNKEL: Kartenfarben = { meer: "#0a1a2e", land: "#1f3a34", linie: "#0b1b2b" };
export const KARTE_HELL: Kartenfarben = { meer: "#5b7f9c", land: "#7d9a7c", linie: "#22384a" };
/** Ort des Nutzers */
export const ORT = "#ff5a2e";

/** Deckkraft von Wolken und Regen; in der Vorhersage bleibt das letzte Wolkenbild nur als blasser Grund stehen.
 *  Im Nachtbetrieb blendet eine weiße Wolkendecke, darum dort nur `wolkenNacht` davon. */
export const DECKKRAFT = { wolken: 0.96, wolkenVorhersage: 0.4, regen: 0.9, regenAllein: 0.72, wolkenNacht: 0.45 };
/** Strichstärke und Deckkraft der Linien */
export const LINIEN = { bundeslaender: [0.9, 0.45], kueste: [1.2, 0.6], grenzen: [1.5, 0.6], deutschland: [2.4, 0.85] } as const;
