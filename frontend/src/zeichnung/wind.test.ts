import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { windfarbe } from "./farben";
import { zeichneWind, type Windansicht } from "./wind";
import type { Form } from "./svg";

const ANSICHTEN: Windansicht[] = ["kompass", "windsack", "baum"];
const FORMEN: Form[] = ["bild", "S", "M", "L"];
const WINDE = [0, 0.4, 7, 28, 61, 95, 125, 180];

describe("Windansichten", () => {
  it("zeichnen jede Windstärke in jeder Form und jedem Modus ohne Rechenfehler", () => {
    for (const ansicht of ANSICHTEN)
      for (const form of FORMEN)
        for (const modus of ["hell", "dunkel", "nacht"] as const)
          for (const wind of WINDE) {
            const svg = zeichneWind(ansicht, { wind, boeen: wind * 1.5, grad: 359.6 }, form, modus);
            expect(svg, `${ansicht} ${form} ${modus} ${wind}`).not.toMatch(/NaN|undefined|Infinity/);
          }
  });

  it("nennen Wind, Richtung und Böen für die Sprachausgabe", () => {
    expect(zeichneWind("baum", { wind: 20, boeen: 51.8, grad: 219 }, "S", "dunkel")).toContain('aria-label="Wind 20 km/h aus Südwest, Böen 52 km/h"');
    expect(zeichneWind("kompass", { wind: 0, boeen: 3, grad: 0 }, "bild", "dunkel")).toContain("Windstill, Böen 3 km/h");
  });

  it("vergeben je Zeichnung eigene Kennungen", () => {
    const kennungen = (svg: string) => [...svg.matchAll(/ id="(\w+)"/g)].map((m) => m[1]);
    const w = { wind: 30, boeen: 50, grad: 90 };
    const alle = [...kennungen(zeichneWind("kompass", w, "M", "hell")), ...kennungen(zeichneWind("kompass", w, "M", "hell"))];
    expect(new Set(alle).size).toBe(alle.length);
  });

  it("stehen genau so im gemeinsamen Katalog", () => {
    const katalog = JSON.parse(readFileSync(new URL("../../../gemeinsam/telefon-katalog.json", import.meta.url), "utf-8"));
    const wahl = katalog.typen.wind.einstellungen.find((e: { schluessel: string }) => e.schluessel === "ansicht");
    expect(wahl.optionen.map((o: { wert: string }) => o.wert)).toEqual(ANSICHTEN);
    expect(wahl.standard).toBe("kompass");
  });
});

it("Nachtbetrieb kennt nur Rot", () => {
  for (const wind of WINDE) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(windfarbe(wind, "nacht").slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g * 2);
    expect(r).toBeGreaterThan(b * 2);
  }
});
