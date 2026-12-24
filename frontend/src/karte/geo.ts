// Land, Grenzen und Städte des Wolkenausschnitts aus europa.json (erzeugt mit tools/kartenlinien.mjs), als GeoJSON.
// Erst laden, wenn eine Karte sie braucht.
import type { Feature, FeatureCollection, Position } from "geojson";
import quelle from "./europa.json?url";

export interface Stadt {
  name: string;
  lon: number;
  lat: number;
  rang: number; // 1 schon in der weiten Ansicht, 3 erst in der Nähe
}

export interface Europa {
  land: Position[][];
  kueste: Position[][];
  grenzen: Position[][];
  deutschland: Position[][];
  bundeslaender: Position[][];
  staedte: Stadt[];
}

type Linienart = Exclude<keyof Europa, "staedte" | "land">;
interface Gepackt extends Record<Linienart | "land", number[][]> {
  teiler: number;
  staedte: [string, number, number, number][];
}

/** Erster Punkt, danach Schritte, in ganzen Teilen eines Grads. */
export function entpacke(linie: number[], teiler: number): Position[] {
  const aus: Position[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i < linie.length; i += 2) {
    x += linie[i];
    y += linie[i + 1];
    aus.push([x / teiler, y / teiler]);
  }
  return aus;
}

let laufend: Promise<Europa> | undefined;

export function ladeEuropa(): Promise<Europa> {
  laufend ??= fetch(quelle)
    .then((a) => (a.ok ? (a.json() as Promise<Gepackt>) : Promise.reject(new Error(`Kartenlinien: ${a.status}`))))
    .then((g) => {
      const alle = (l: number[][]) => l.map((p) => entpacke(p, g.teiler));
      return {
        land: alle(g.land),
        kueste: alle(g.kueste),
        grenzen: alle(g.grenzen),
        deutschland: alle(g.deutschland),
        bundeslaender: alle(g.bundeslaender),
        staedte: g.staedte.map(([name, lon, lat, rang]) => ({ name, lon, lat, rang })),
      };
    });
  laufend.catch(() => (laufend = undefined)); // beim nächsten Mal neu versuchen
  return laufend;
}

const sammlung = (features: Feature[]): FeatureCollection => ({ type: "FeatureCollection", features });

/** Landflächen, jede Insel für sich (Meere im Land gibt es in diesem Ausschnitt nicht). */
export const landflaeche = (e: Europa): FeatureCollection => sammlung(e.land.map((r) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [r] } })));

export const linien = (e: Europa): FeatureCollection =>
  sammlung((["bundeslaender", "kueste", "grenzen", "deutschland"] as const).map((art) => ({ type: "Feature", properties: { art }, geometry: { type: "MultiLineString", coordinates: e[art] } })));

export const staedte = (e: Europa): FeatureCollection =>
  sammlung(e.staedte.map(({ name, rang, lon, lat }) => ({ type: "Feature", properties: { name, rang }, geometry: { type: "Point", coordinates: [lon, lat] } })));
