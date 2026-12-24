// Erzeugt src/karte/europa.json: Land, Küsten, Grenzen und Städte im Ausschnitt der Wolkenbilder.
//   node tools/kartenlinien.mjs [bundeslaender.json]
// Land und Staatsgrenzen: Natural Earth über das Paket world-atlas (gemeinfrei). Die Grenzen zwischen den Bundesländern
// kommen aus einer eigenen Datei { bundeslaender: { "01": [name, [ring, ...]] } } mit Ringen in Web-Mercator durch 100
// (Quelle: BKG, dl-de/by-2-0); ohne sie bleiben die vorhandenen Bundesländer stehen.
// Koordinaten: ganze Zahlen in Hundertstelgrad, je Linie der erste Punkt, danach die Schritte.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { feature, mesh } from "topojson-client";

const ZIEL = new URL("../src/karte/europa.json", import.meta.url);
const [WEST, SUED, OST, NORD] = [-24, 28, 42, 67]; // Wolkenbild mit Rand, damit Ausschnitte am Bildrand gefüllt sind
const TEILER = 100;
const TOLERANZ = 0.012; // Grad
const DEUTSCHLAND = "276";

const lies = (name) => JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${name}`, import.meta.url), "utf-8"));

/** Linie ausdünnen (Douglas-Peucker). */
function duenn(p, eps) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy);
  let weit = 0;
  let wo = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = l ? Math.abs(dx * (a[1] - p[i][1]) - (a[0] - p[i][0]) * dy) / l : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > weit) [weit, wo] = [d, i];
  }
  return weit > eps ? [...duenn(p.slice(0, wo + 1), eps).slice(0, -1), ...duenn(p.slice(wo), eps)] : [a, b];
}

/** Fläche am Ausschnitt abschneiden (Sutherland-Hodgman). */
function schneide(ring) {
  const kanten = [[0, WEST, 1], [0, OST, -1], [1, SUED, 1], [1, NORD, -1]];
  return kanten.reduce((p, [achse, wert, seite]) => {
    const drin = (q) => (q[achse] - wert) * seite >= 0;
    const aus = [];
    p.forEach((q, i) => {
      const v = p.at(i - 1);
      if (drin(q) !== drin(v)) {
        const t = (wert - v[achse]) / (q[achse] - v[achse]);
        aus.push([v[0] + t * (q[0] - v[0]), v[1] + t * (q[1] - v[1])]);
      }
      if (drin(q)) aus.push(q);
    });
    return aus;
  }, ring);
}

/** Linie in die Stücke innerhalb des Ausschnitts teilen. */
function stuecke(linie) {
  const aus = [];
  let stueck = [];
  for (const q of linie) {
    if (q[0] > WEST && q[0] < OST && q[1] > SUED && q[1] < NORD) stueck.push(q);
    else if (stueck.length) (aus.push(stueck), (stueck = []));
  }
  return [...aus, stueck].filter((s) => s.length > 1);
}

function packe(linie) {
  let [x, y] = [0, 0];
  return linie.flatMap((q) => {
    const [nx, ny] = q.map((w) => Math.round(w * TEILER));
    const schritt = [nx - x, ny - y];
    [x, y] = [nx, ny];
    return schritt;
  });
}

const land = lies("land-50m.json");
const staaten = lies("countries-50m.json");
const flaechen = feature(land, land.objects.land).features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
const linien = (filter) => mesh(staaten, staaten.objects.countries, filter).coordinates.flatMap(stuecke);

function bundeslaender(datei) {
  const grad = ([x, y]) => [(x * 100) / 111319.490793, ((2 * Math.atan(Math.exp((y * 100) / 6378137)) - Math.PI / 2) * 180) / Math.PI];
  const kanten = new Map();
  for (const [, ringe] of Object.values(JSON.parse(readFileSync(datei, "utf-8")).bundeslaender)) {
    for (const r of ringe) {
      for (let i = 0; i + 3 < r.length; i += 2) {
        const [a, b] = [`${r[i]},${r[i + 1]}`, `${r[i + 2]},${r[i + 3]}`];
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        kanten.set(k, (kanten.get(k) ?? 0) + 1);
      }
    }
  }
  // Nur Kanten, die zwei Länder teilen; zu Linien aneinanderhängen
  const nachbarn = new Map();
  for (const [k, n] of kanten) {
    const [a, b] = k.split("|");
    if (n < 2 || a === b) continue;
    for (const [von, nach] of [[a, b], [b, a]]) nachbarn.set(von, (nachbarn.get(von) ?? new Set()).add(nach));
  }
  const aus = [];
  const gehe = (start) => {
    const linie = [start];
    for (let hier = start; nachbarn.get(hier)?.size; ) {
      const [weiter] = nachbarn.get(hier);
      nachbarn.get(hier).delete(weiter);
      nachbarn.get(weiter).delete(hier);
      linie.push((hier = weiter));
      if (nachbarn.get(hier).size !== 1) break; // Knoten: hier treffen sich mehrere Grenzen
    }
    if (linie.length > 1) aus.push(linie.map((p) => grad(p.split(",").map(Number))));
  };
  for (const [p] of [...nachbarn].filter(([, n]) => n.size !== 2)) while (nachbarn.get(p).size) gehe(p);
  for (const p of nachbarn.keys()) while (nachbarn.get(p).size) gehe(p);
  return aus;
}

// Städte: Rang 1 schon in der weiten Ansicht, 3 erst in der Nähe
const STAEDTE = `Berlin 13.40 52.52 1|Hamburg 9.99 53.55 1|München 11.58 48.14 1|Köln 6.96 50.94 1|Frankfurt 8.68 50.11 2|Stuttgart 9.18 48.78 2|Dresden 13.74 51.05 2|Leipzig 12.37 51.34 2|Nürnberg 11.08 49.45 2|Hannover 9.73 52.37 2|Rostock 12.10 54.09 2|Bremen 8.80 53.08 3|Kiel 10.13 54.32 3|Erfurt 11.03 50.98 3|Magdeburg 11.63 52.13 3|Dortmund 7.47 51.51 3|Kassel 9.48 51.31 3|Saarbrücken 7.00 49.24 3|Freiburg 7.85 48.00 3|Mainz 8.27 50.00 3|Schwerin 11.41 53.63 3|Potsdam 13.06 52.40 3|Chemnitz 12.92 50.83 3|Halle 11.97 51.48 3|Regensburg 12.10 49.02 3|Augsburg 10.90 48.37 3|Ulm 9.99 48.40 3|Würzburg 9.95 49.79 3|Münster 7.63 51.96 3|Flensburg 9.44 54.79 3|Cottbus 14.33 51.76 3|Paris 2.35 48.86 1|London -0.13 51.51 1|Rom 12.50 41.90 1|Madrid -3.70 40.42 1|Wien 16.37 48.21 1|Warschau 21.01 52.23 1|Oslo 10.75 59.91 1|Stockholm 18.07 59.33 1|Kopenhagen 12.57 55.68 1|Dublin -6.26 53.35 1|Budapest 19.04 47.50 1|Prag 14.42 50.09 1|Athen 23.73 37.98 1|Lissabon -9.14 38.72 1|Helsinki 24.94 60.17 1|Bukarest 26.10 44.43 1|Kiew 30.52 50.45 1|Minsk 27.57 53.90 1|Zürich 8.54 47.37 2|Brüssel 4.35 50.85 2|Amsterdam 4.90 52.37 2|Bern 7.45 46.95 3|Luxemburg 6.13 49.61 3|Mailand 9.19 45.46 2|Venedig 12.34 45.44 3|Neapel 14.27 40.85 2|Palermo 13.36 38.12 2|Barcelona 2.17 41.39 2|Valencia -0.38 39.47 2|Sevilla -5.98 37.39 2|Porto -8.61 41.15 2|Bordeaux -0.58 44.84 2|Lyon 4.84 45.76 2|Marseille 5.37 43.30 2|Nantes -1.55 47.22 2|Straßburg 7.75 48.58 3|Edinburgh -3.19 55.95 2|Manchester -2.24 53.48 2|Belfast -5.93 54.60 2|Zagreb 15.98 45.81 2|Laibach 14.51 46.05 3|Sarajevo 18.41 43.86 2|Belgrad 20.46 44.80 2|Sofia 23.32 42.70 2|Skopje 21.43 42.00 3|Tirana 19.82 41.33 2|Thessaloniki 22.94 40.64 2|Breslau 17.04 51.11 2|Krakau 19.94 50.06 2|Danzig 18.65 54.35 2|Posen 16.93 52.41 3|Stettin 14.55 53.43 3|Bratislava 17.11 48.15 3|Salzburg 13.04 47.80 3|Innsbruck 11.39 47.27 3|Graz 15.44 47.07 3|Brünn 16.61 49.20 3|Pilsen 13.38 49.75 3|Lemberg 24.03 49.84 2|Vilnius 25.28 54.69 2|Riga 24.11 56.95 2|Tallinn 24.75 59.44 2|Göteborg 11.97 57.71 2|Malmö 13.00 55.60 3|Aarhus 10.21 56.16 3|Bergen 5.32 60.39 2|Odessa 30.73 46.48 2|Tunis 10.17 36.81 2|Algier 3.06 36.75 2`
  .split("|")
  .map((z) => z.split(" "))
  .map(([name, lon, lat, rang]) => [name, +lon, +lat, +rang])
  .sort((a, b) => a[3] - b[3]);

const alt = existsSync(ZIEL) ? JSON.parse(readFileSync(ZIEL, "utf-8")) : {};
const packeAlle = (l) => l.map((p) => packe(duenn(p, TOLERANZ))).filter((p) => p.length > 2);
const ring = (r) => {
  const p = schneide(r.slice(0, -1));
  if (p.length < 3) return [];
  const h = p.length >> 1; // zwei Hälften, sonst fällt ein geschlossener Ring beim Ausdünnen zusammen
  return [...duenn(p.slice(0, h + 1), TOLERANZ).slice(0, -1), ...duenn([...p.slice(h), p[0]], TOLERANZ)];
};
const aus = {
  teiler: TEILER,
  land: flaechen.flat().map(ring).filter((r) => r.length > 3).map(packe),
  kueste: packeAlle(flaechen.flat().flatMap((r) => stuecke(r))),
  grenzen: packeAlle(linien((a, b) => a !== b && a.id !== DEUTSCHLAND && b.id !== DEUTSCHLAND)),
  deutschland: packeAlle(linien((a, b) => a !== b && (a.id === DEUTSCHLAND || b.id === DEUTSCHLAND))),
  bundeslaender: process.argv[2] ? packeAlle(bundeslaender(process.argv[2])) : (alt.bundeslaender ?? []),
  staedte: STAEDTE,
};
writeFileSync(ZIEL, JSON.stringify(aus) + "\n");
console.log(Object.entries(aus).map(([k, v]) => `${k} ${v.length ?? v}`).join(", "), `${JSON.stringify(aus).length} Zeichen`);
