import { describe, expect, it } from "vitest";
import type { Kompakt } from "../../kern/kompakt";
import { lagebild, type Teil } from "./lagebild";
import probe from "./probe.json";

// probe.json: echte Antwort eines Dezemberabends (Nebel, Frost, ab Dienstag Regen), Ort umbenannt.
const daten = probe as unknown as Kompakt;
const ABEND = new Date("2026-12-04T21:15:00+01:00");
const text = (t: Teil[]) => t.map((x) => x.text).join("");

describe("lagebild am Abend", () => {
  const l = lagebild(daten, ABEND)!;
  it("fasst die Nacht und den Wechsel in einem Satz", () => {
    expect(text(l.satz)).toBe("Neblige Frostnacht, bis -2°. Ab Dienstag wird es milder und nass.");
  });
  it("färbt nur die Temperatur", () => {
    expect(l.satz.filter((t) => t.temp !== undefined).map((t) => t.text)).toEqual(["bis -2°"]);
  });
  it("beschreibt den nächsten Tag", () => {
    expect(text(l.unter)).toBe("Morgen bleibt es neblig und frostig, höchstens 0°.");
  });
  it("gibt einen Ausblick in vier Schritten bis zum Ende der Vorhersage", () => {
    expect(l.ausblick.map((a) => a.wann)).toEqual(["heute Nacht", "morgen", "So bis Mo", "ab Dienstag"]);
    expect(text(l.ausblick[0].titel)).toBe("Nebel, Frost bis -2°");
    expect(l.ausblick[0].tag).toBe(false);
    // Frost die ganze Nacht ist kein Dauerfrost; das Wort gilt nur für Tage
    expect(l.ausblick[0].text).not.toBe("Dauerfrost");
    // Hoch morgen -0,3 °C wird als 0° angezeigt, also kein Dauerfrost
    expect(text(l.ausblick[1].titel)).toBe("Nebel, -2° bis 0°");
    expect(l.ausblick[1].text).not.toBe("Dauerfrost");
    expect(l.ausblick[3].text).toBe("55 bis 69 % Regenrisiko");
  });
  it("zeigt nur Auffälliges", () => {
    expect(l.auffaellig.map((a) => a.schluessel)).toEqual(["luft"]);
  });
});

describe("lagebild am Tag", () => {
  const MITTAG = new Date("2026-12-05T11:00:00+01:00");
  // Stunden des Folgetags als laufend: Index auf 11 Uhr am Samstag
  const idx = daten.stunden.findIndex((s) => s.zeit.startsWith("2026-12-05T11"));
  const tag = { ...daten, jetzt_index: idx, tage: daten.tage.slice(1) };
  const l = lagebild(tag, MITTAG)!;
  it("beginnt mit dem Tag und nennt danach die Nacht", () => {
    expect(text(l.satz)).toMatch(/^(Nebliger|Grauer|Freundlicher) Tag, bis 0°\./);
    expect(l.ausblick[0].wann).toBe("heute");
    expect(l.ausblick[1].wann).toBe("heute Nacht");
    expect(text(l.unter)).toMatch(/^Heute Nacht (wird|bleibt) es .+, Frost bis -\d°\.$/);
  });
});

describe("auffällige Werte", () => {
  it("nennt starke Böen zuerst und höchstens drei Werte", () => {
    const stuermisch = {
      ...daten,
      stunden: daten.stunden.map((s) => ({ ...s, boeen: 72, gefuehlt: -12 })),
      jetzt: { ...daten.jetzt!, sicht_km: 0.4 },
    };
    const l = lagebild(stuermisch, ABEND)!;
    expect(l.auffaellig.map((a) => a.schluessel)).toEqual(["boeen", "gefuehlt", "sicht"]);
    expect(l.auffaellig[0].wert).toBe("72 km/h");
    expect(text(l.satz)).toMatch(/^Stürmische Frostnacht/);
  });
  it("lässt die Liste leer, wenn nichts auffällt", () => {
    const ruhig = { ...daten, luft: { ...daten.luft!, index: 18, stufe: "Gut" } };
    expect(lagebild(ruhig, ABEND)!.auffaellig).toEqual([]);
  });
});
