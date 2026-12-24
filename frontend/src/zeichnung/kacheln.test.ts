import { describe, expect, it } from "vitest";
import probe from "../telefon/lage/probe.json";
import { wettercodes } from "../kern/gemeinsam";
import type { Kompakt } from "../kern/kompakt";
import { himmelswerte, jetztwerte, regenwerte, stundenwerte, tagwerte, warnwerte } from "../kern/szene";
import { sonnenhoehe } from "../kern/sonne";
import type { Modus } from "./farben";
import { himmel, type Himmelswerte } from "./himmel";
import { zeichneJetzt } from "./jetzt";
import { zeichneRegen } from "./regen";
import { istVerlauf, stundeBei, zeichneStunden } from "./stunden";
import { umbruch } from "./svg";
import { zeichneSymbol } from "./symbol";
import { zeichneTage } from "./tage";
import { zeichneWarnungen, type Warnwert } from "./warnung";

const MODI: Modus[] = ["hell", "dunkel", "nacht"];
const FLAECHEN: [number, number][] = [[110, 60], [122, 122], [250, 122], [378, 122], [122, 378], [250, 250], [378, 378], [900, 172]];
const FEHLER = /NaN|undefined|Infinity|null/;
const d = (probe as unknown as { data?: Kompakt }).data ?? (probe as unknown as Kompakt);
const zeit = new Date(d.zeit);
const warnung = (stufe: number, ereignis: string): Warnwert => ({ stufe, ereignis, zeitraum: "bis 18 Uhr", beschreibung: "Es treten Böen auf.", lauf: 0.4 });

function ueberall(zeichne: (b: number, h: number, modus: Modus) => string): void {
  for (const [b, h] of FLAECHEN) for (const modus of MODI) expect(zeichne(b, h, modus), `${b}x${h} ${modus}`).not.toMatch(FEHLER);
}

describe("Zeichnungen der Startansicht", () => {
  it("entstehen aus einer echten Antwort in jeder Größe ohne Rechenfehler", () => {
    ueberall((b, h, m) => zeichneJetzt(jetztwerte(d, zeit, ["wind", "feuchte", "sicht"])!, b, h, m));
    ueberall((b, h, m) => zeichneStunden(stundenwerte(d, 19), b, h, m, 4));
    ueberall((b, h, m) => zeichneTage(tagwerte(d), b, h, m));
    ueberall((b, h, m) => zeichneRegen(regenwerte(d)!, b, h, m, 3));
  });

  it("vertragen leere und einzelne Werte", () => {
    ueberall((b, h, m) => zeichneStunden([], b, h, m) + zeichneStunden(stundenwerte(d, 1), b, h, m));
    ueberall((b, h, m) => zeichneTage([], b, h, m) + zeichneTage(tagwerte(d, 1), b, h, m));
  });

  it("zeichnen jeden Himmel", () => {
    const lagen: Himmelswerte[] = [-40, -5, 0, 5, 60].flatMap((hoehe) => [
      { hoehe, wolken: 0, wind: 0 }, { hoehe, wolken: 100, wind: 140, regen: 90, blitz: true }, { hoehe, wolken: 80, wind: 5, schnee: 8 }, { hoehe, wolken: 60, wind: 0, nebel: 1, mond: 0 },
    ]);
    for (const o of lagen) for (const modus of MODI) expect(himmel(250, 122, o, modus)).not.toMatch(FEHLER);
  });

  it("haben für jede Wetterart ein Symbol", () => {
    for (const { art } of wettercodes.gruppen) for (const modus of MODI) expect(zeichneSymbol(art, false, modus)).toMatch(/<path|<circle/);
  });

  it("finden die Stunde unter dem Zeiger", () => {
    expect(stundeBei(0, 560, 19)).toBe(0);
    expect(stundeBei(0.5, 560, 19)).toBe(9);
    expect(stundeBei(1, 560, 19)).toBe(18);
    expect(istVerlauf(378, 250)).toBe(true);
    expect(istVerlauf(378, 122)).toBe(false);
  });
});

describe("Warnungen", () => {
  it("stehen in jeder Stufe und Zahl ohne Rechenfehler da", () => {
    for (let n = 0; n <= 5; n++) ueberall((b, h, m) => zeichneWarnungen(Array.from({ length: n }, (_, i) => warnung(4 - (i % 4), "Schweres Gewitter mit Orkanböen")), "", b, h, m));
  });

  it("zählen, was nicht mehr hineinpasst", () => {
    const vier = [4, 3, 2, 1].map((s) => warnung(s, "Frost"));
    expect(zeichneWarnungen(vier, "", 122, 122, "dunkel")).toContain("+3\u00a0weitere");
    expect(zeichneWarnungen(vier, "", 378, 300, "dunkel")).not.toContain("weitere<");
  });

  it("geben fremden Text nie als Auszeichnung weiter", () => {
    const svg = zeichneWarnungen([warnung(2, '<img src=x onerror="a()">')], "", 378, 250, "dunkel");
    expect(svg).not.toContain("<img");
  });

  it("melden ein Ende nur, wenn die Warnung schon gilt", () => {
    const w = { stufe: 1, ereignis: "Frost", beschreibung: "", von: "2026-12-24T10:00:00+01:00", bis: "2026-12-24T20:00:00+01:00" };
    const lauf = (z: string) => warnwerte({ ...d, warnungen: [w] } as unknown as Kompakt, new Date(z)).liste[0].lauf;
    expect(lauf("2026-12-24T09:00:00+01:00")).toBeNull();
    expect(lauf("2026-12-24T15:00:00+01:00")).toBeCloseTo(0.5);
  });
});

it("Zustand und Himmel widersprechen sich nicht: Wer Regen meldet, zeigt Wolke und Regen", () => {
  const o = himmelswerte({ ...d, regen: null, jetzt: { ...d.jetzt!, code: 61, regen_mm: 0, bewoelkung: 0 } }, zeit)!;
  expect(o.regen).toBeGreaterThan(0);
  expect(o.wolken).toBeGreaterThanOrEqual(70);
});

it("Sonnenhöhe stimmt mit bekannten Ständen überein", () => {
  // Berlin zur Sommersonnenwende mittags rund 61 Grad, zur Wintersonnenwende rund 14
  expect(sonnenhoehe(new Date("2026-06-21T11:08:00Z"), 52.52, 13.4)).toBeCloseTo(60.9, 0);
  expect(sonnenhoehe(new Date("2026-12-21T11:05:00Z"), 52.52, 13.4)).toBeCloseTo(14, 0);
  expect(sonnenhoehe(new Date("2026-12-21T23:00:00Z"), 52.52, 13.4)).toBeLessThan(-50);
});

it("Umbruch hält die Zeilenzahl ein und kürzt sichtbar", () => {
  expect(umbruch("Überwiegend bewölkt", 100, 15, 2)).toEqual(["Überwiegend", "bewölkt"]);
  const lang = umbruch("Schweres Gewitter mit Orkanböen und Hagel", 100, 15, 2);
  expect(lang).toHaveLength(2);
  expect(lang[1]).toMatch(/\.\.\.$/);
});
