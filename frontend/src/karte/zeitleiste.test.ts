import { describe, expect, it } from "vitest";
import type { Radarbild, Wolkenbild } from "./bilder";
import { entpacke } from "./geo";
import { jetztStelle, rueckblickStufen, zeitleiste } from "./zeitleiste";
import { sichtbareStaedte, zoomFuer } from "./grund";
import { schrittText } from "./worte";

const JETZT = Date.UTC(2026, 11, 24, 4, 55);
const um = (min: number) => new Date(JETZT + min * 60_000).toISOString();
const reihe = (von: number, bis: number, schritt: number) => Array.from({ length: (bis - von) / schritt + 1 }, (_, i) => von + i * schritt);
const radar: Radarbild[] = reihe(-180, 120, 5).map((m) => ({ id: `r${m}`, zeit: um(m), offset: m, art: m > 0 ? "vorhersage" : "gemessen" }));
const wolken: Wolkenbild[] = reihe(-195, -25, 10).map((m) => ({ id: `w${m}`, zeit: um(m) })); // letztes Bild 04:30
const alles = { regen: true, wolken: true, rueckblickMin: 180 };

describe("Zeitleiste", () => {
  it("nimmt mit Wolken 10-Minuten-Schritte und dazu jetzt", () => {
    const l = zeitleiste(radar, wolken, alles);
    expect(l.filter((s) => s.offset !== 0).every((s) => new Date(s.zeit).getUTCMinutes() % 10 === 0)).toBe(true);
    expect(l[jetztStelle(l)].offset).toBe(0);
    expect(l.map((s) => s.offset)).toEqual([...l.map((s) => s.offset)].sort((a, b) => a - b));
  });

  it("legt zu jedem Regenbild das passende Wolkenbild und nennt dessen Zeit, wenn es älter ist", () => {
    const l = zeitleiste(radar, wolken, alles);
    const genau = l.find((s) => s.offset === -55)!;
    expect([genau.regen, genau.wolken, genau.wolkenZeit]).toEqual(["r-55", "w-55", null]);
    expect(l[jetztStelle(l)]).toMatchObject({ wolken: "w-25", wolkenZeit: um(-25) });
    expect(schrittText(l.at(-1)!, "Europe/Berlin")).toBe("Vorhersage, in 115 Minuten, Wolken von 05:30");
  });

  it("zeigt keine Wolken von gestern zu gemessenem Regen", () => {
    const l = zeitleiste(radar, [{ id: "alt", zeit: um(-600) }], alles);
    expect(l[jetztStelle(l)].wolken).toBeNull();
  });

  it("läuft mit einer Quelle allein weiter", () => {
    expect(zeitleiste([], wolken, alles).every((s) => s.wolken && !s.regen)).toBe(true);
    expect(zeitleiste(radar, [], alles)).toHaveLength(radar.length);
    expect(zeitleiste(radar, wolken, { ...alles, wolken: false, rueckblickMin: 60 })[0].offset).toBe(-60);
    expect(zeitleiste([], [], alles)).toEqual([]);
    expect(zeitleiste(radar, wolken, { ...alles, regen: false, wolken: false })).toEqual([]);
  });
});

it("bietet nur Rückblicke an, die das Archiv hergibt", () => {
  expect([0, 24, 336].map(rueckblickStufen)).toEqual([[3], [3, 12, 24], [3, 12, 24, 336]]);
});

it("entpackt Kartenlinien aus Schritten", () => {
  expect(entpacke([1000, 5000, 5, -10], 100)).toEqual([[10, 50], [10.05, 49.9]]);
});

describe("Kartengrund der Kachel", () => {
  const zeitz = { lon: 12.14, lat: 51.05 };
  const stadt = (name: string, lon: number, lat: number, rang: number) => ({ name, lon, lat, rang });

  it("zeigt klein nur große Städte und nie eine unter dem Ort", () => {
    const alle = [stadt("Berlin", 13.4, 52.52, 1), stadt("Zeitz", 12.14, 51.05, 1), stadt("Dresden", 13.74, 51.05, 2)];
    const namen = (b: number, h: number) => sichtbareStaedte(alle, { ...zeitz, zoom: zoomFuer(b), b, h }).map((s) => s.name);
    expect(namen(122, 122)).toEqual([]); // kein Platz für ganze Namen
    expect(namen(378, 250)).toEqual(["Berlin", "Dresden"]);
  });

  it("zeigt größere Kacheln weiter als kleine", () => {
    const km = (b: number) => (156.543 * b) / 2 ** zoomFuer(b);
    expect(km(122)).toBeLessThan(km(250));
    expect(km(250)).toBeLessThan(km(378));
  });
});
