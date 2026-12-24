// Bildlisten von Regenradar und Wolkenradar. Ein Abruf für alle, die gerade zusehen, höchstens einmal je Minute.
import { hole } from "../kern/api";

export type Ecken = [[number, number], [number, number], [number, number], [number, number]]; // ol, or, ur, ul

export interface Radarbild {
  id: string;
  zeit: string; // ISO mit Versatz
  offset: number; // Minuten zum neuesten gemessenen Bild ("jetzt")
  art: "gemessen" | "vorhersage";
}

export interface Wolkenbild {
  id: string;
  zeit: string;
}

export interface Radarliste {
  coords: Ecken;
  frames: Radarbild[];
  archiv_stunden: number; // so weit reicht das eigene Archiv zurück, 0 = aus
}

export interface Wolkenliste {
  coords: Ecken;
  frames: Wolkenbild[];
}

/** So weit reichen die Wolkenbilder zurück. */
export const FILM_STUNDEN = 3;

export const radarUrl = (id: string): string => `/api/v1/radar/bild/${id}.png`;
export const wolkenUrl = (id: string): string => `/api/v1/wolken/bild/${id}.webp`;

const FRISCH_MS = 60_000;
const laufend = new Map<string, { zeit: number; antwort: Promise<unknown> }>();

function geteilt<T>(pfad: string): Promise<T> {
  const da = laufend.get(pfad);
  if (da && Date.now() - da.zeit < FRISCH_MS) return da.antwort as Promise<T>;
  const antwort = hole<T>(pfad);
  laufend.set(pfad, { zeit: Date.now(), antwort });
  antwort.catch(() => laufend.delete(pfad)); // ein Fehlschlag gilt nicht eine Minute lang
  return antwort;
}

export const holeRadar = (stunden = FILM_STUNDEN): Promise<Radarliste> => geteilt(`/radar/rahmen?stunden=${stunden}`);
export const holeWolken = (): Promise<Wolkenliste> => geteilt("/wolken/rahmen");

/** Liegt der Ort im Bild mit diesen Ecken? */
export const deckt = (e: Ecken, lon: number, lat: number): boolean => lon >= e[0][0] && lon <= e[1][0] && lat >= e[2][1] && lat <= e[0][1];
