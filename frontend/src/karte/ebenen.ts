// Wolken, Regen und Kartenlinien als Ebenen einer MapLibre-Karte, gleich für Rechner und Telefon. Nur Typen aus
// MapLibre, damit das Telefon die Bibliothek erst mit der Karte lädt.
// Reihenfolge von unten: Grundkarte, Meer und Land der Wolkenkarte, Wolken, Regen, Linien, Städte.
import type { ExpressionSpecification, ImageSource, Map as Karte } from "maplibre-gl";
import { radarUrl, wolkenUrl, type Ecken } from "./bilder";
import { DECKKRAFT, LINIEN, type Kartenfarben } from "./farben";
import { ladeEuropa, landflaeche, linien, staedte, type Stadt } from "./geo";
import type { Schritt } from "./zeitleiste";

const sicht = (an: boolean) => (an ? "visible" : "none") as "visible" | "none";
const EIGENER_GRUND = ["wolken-meer", "wolken-land"];
const BESCHRIFTUNG = ["wolken-linien", "wolken-staedte"];
// Weit draußen eigene Flächen in ruhigen Farben, nah dran die Grundkarte mit Straßen und Orten
const NACH_ZOOM = (weit: number) => ["interpolate", ["linear"], ["zoom"], 7.5, weit, 9.5, 0] as unknown as ExpressionSpecification;
const nachArt = (stelle: 0 | 1) => ["match", ["get", "art"], ...Object.entries(LINIEN).flatMap(([art, w]) => [art, w[stelle]]), 1] as unknown as ExpressionSpecification;

export interface Bildlage {
  radar: Ecken | null;
  wolken: Ecken | null;
}

function bild(map: Karte, id: string, url: string, ecken: Ecken, vor: string | undefined): void {
  const quelle = map.getSource(id) as ImageSource | undefined;
  if (quelle) {
    quelle.updateImage({ url, coordinates: ecken });
    return;
  }
  map.addSource(id, { type: "image", url, coordinates: ecken });
  map.addLayer({ id, type: "raster", source: id, paint: { "raster-fade-duration": 0 } }, vor && map.getLayer(vor) ? vor : undefined);
}

/** Bilder eines Schritts zeigen; was der Schritt nicht hat, verschwindet. `ueber` ist die Ebene, unter der der Regen liegt. */
export function zeigeSchritt(map: Karte, s: Schritt, lage: Bildlage, ueber: string, nacht: boolean): void {
  if (s.regen && lage.radar) bild(map, "radar", radarUrl(s.regen), lage.radar, map.getLayer("wolken-linien") ? "wolken-linien" : ueber);
  if (s.wolken && lage.wolken) bild(map, "wolken", wolkenUrl(s.wolken), lage.wolken, ["radar", "wolken-linien"].find((id) => map.getLayer(id)) ?? ueber);
  if (map.getLayer("radar")) {
    map.setLayoutProperty("radar", "visibility", sicht(!!s.regen));
    map.setPaintProperty("radar", "raster-opacity", s.wolken ? DECKKRAFT.regen : DECKKRAFT.regenAllein);
  }
  if (map.getLayer("wolken")) {
    map.setLayoutProperty("wolken", "visibility", sicht(!!s.wolken));
    map.setPaintProperty("wolken", "raster-opacity", (s.art === "vorhersage" ? DECKKRAFT.wolkenVorhersage : DECKKRAFT.wolken) * (nacht ? DECKKRAFT.wolkenNacht : 1));
  }
}

/** Alle Bilder ausblenden (nichts gewählt oder nichts da). */
export function leereBilder(map: Karte): void {
  for (const id of ["radar", "wolken"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
}

/** Name einer Stadt als Bild: MapLibre bräuchte für Text einen eigenen Schriftdienst. */
function schildBild({ name, rang }: Stadt, farben: Kartenfarben): ImageData {
  const DICHTE = 2;
  const schrift = `600 ${rang === 1 ? 14 : 13}px Barlow, system-ui, sans-serif`;
  const x = document.createElement("canvas").getContext("2d")!;
  x.font = schrift;
  const [b, h] = [Math.ceil(x.measureText(name).width) + 16, 20];
  x.canvas.width = b * DICHTE;
  x.canvas.height = h * DICHTE;
  x.scale(DICHTE, DICHTE);
  x.font = schrift;
  x.lineJoin = "round";
  x.strokeStyle = farben.linie;
  x.fillStyle = "#fff";
  x.lineWidth = 1.4;
  x.beginPath();
  x.arc(5, h / 2, 2.3, 0, 7);
  x.stroke();
  x.fill();
  x.lineWidth = 3.4;
  x.strokeText(name, 11, h / 2 + 4.6);
  x.fillText(name, 11, h / 2 + 4.6);
  return x.getImageData(0, 0, b * DICHTE, h * DICHTE);
}

/** Eigenes Land und Meer, Grenzen und Städte anlegen; einmal je Karte, sobald die Wolken zum ersten Mal an sind.
 *  `ueber` ist die Ebene, unter der die Linien liegen; Land und Meer liegen gleich über der Grundkarte. */
export async function legeWolkenkarteAn(map: Karte, farben: Kartenfarben, ueber: string): Promise<void> {
  const [europa] = await Promise.all([ladeEuropa(), document.fonts.load("600 14px Barlow")]);
  if (!map.getStyle() || map.getSource("wolken-land")) return; // Karte abgebaut oder schon angelegt
  const unten = map.getStyle().layers[1]?.id;
  const oben = map.getLayer(ueber) ? ueber : undefined;
  const lagen = europa.land.flat();
  const [w, o] = [Math.min(...lagen.map((p) => p[0])), Math.max(...lagen.map((p) => p[0]))];
  const [s, n] = [Math.min(...lagen.map((p) => p[1])), Math.max(...lagen.map((p) => p[1]))];
  map.addSource("wolken-meer", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[w, s], [o, s], [o, n], [w, n], [w, s]]] } } });
  map.addSource("wolken-land", { type: "geojson", data: landflaeche(europa) });
  map.addSource("wolken-linien", { type: "geojson", data: linien(europa) });
  map.addSource("wolken-staedte", { type: "geojson", data: staedte(europa) });
  map.addLayer({ id: "wolken-meer", type: "fill", source: "wolken-meer", paint: { "fill-color": farben.meer, "fill-opacity": NACH_ZOOM(1) } }, unten);
  map.addLayer({ id: "wolken-land", type: "fill", source: "wolken-land", paint: { "fill-color": farben.land, "fill-opacity": NACH_ZOOM(1), "fill-antialias": false } }, unten);
  map.addLayer({ id: "wolken-linien", type: "line", source: "wolken-linien", layout: { "line-join": "round" }, paint: { "line-color": farben.linie, "line-width": nachArt(0), "line-opacity": nachArt(1) } }, oben);
  for (const st of europa.staedte) if (!map.hasImage(`stadt-${st.name}`)) map.addImage(`stadt-${st.name}`, schildBild(st, farben), { pixelRatio: 2 });
  map.addLayer(
    {
      id: "wolken-staedte",
      type: "symbol",
      source: "wolken-staedte",
      filter: ["<=", ["get", "rang"], ["step", ["zoom"], 1, 5, 2, 6.6, 3]] as unknown as ExpressionSpecification as never,
      layout: { "icon-image": ["concat", "stadt-", ["get", "name"]], "icon-anchor": "left", "icon-offset": [-5, 0], "icon-padding": 6, "symbol-sort-key": ["get", "rang"] },
    },
    oben,
  );
}

/** Wolkenkarte ein- oder ausblenden. `grund`: eigenes Land und Meer zeigen (nicht über einem Luftbild). */
export function zeigeWolkenkarte(map: Karte, an: boolean, grund: boolean): void {
  for (const id of BESCHRIFTUNG) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", sicht(an));
  for (const id of EIGENER_GRUND) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", sicht(an && grund));
}

export function faerbeWolkenkarte(map: Karte, farben: Kartenfarben): void {
  if (!map.getLayer("wolken-land")) return;
  map.setPaintProperty("wolken-meer", "fill-color", farben.meer);
  map.setPaintProperty("wolken-land", "fill-color", farben.land);
  map.setPaintProperty("wolken-linien", "line-color", farben.linie);
}
