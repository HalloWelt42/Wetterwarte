// Worte zum gezeigten Schritt, gleich an Rechner und Telefon.
import { uhrzeit } from "../kern/zeit";
import type { Schritt } from "./zeitleiste";

const minuten = (n: number): string => (n === 1 ? "1 Minute" : n < 120 ? `${n} Minuten` : `${Math.round(n / 60)} Stunden`);

export function schrittText(s: Schritt, zone: string): string {
  const wann = s.offset === 0 ? (s.regen ? "jetzt" : "neuestes Bild") : s.offset < 0 ? `vor ${minuten(-s.offset)}` : `Vorhersage, in ${minuten(s.offset)}`;
  return s.art === "vorhersage" && s.wolkenZeit ? `${wann}, Wolken von ${uhrzeit(s.wolkenZeit, zone)}` : wann;
}
