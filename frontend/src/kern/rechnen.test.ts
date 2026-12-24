import { describe, expect, it } from "vitest";
import probe from "../telefon/lage/probe.json";
import { beginnZeit, hinweisUnter, kaumRegen, regenAb, regenAbText, regenHeute } from "./rechnen";
import type { Ereignis, Kompakt, Regen } from "./kompakt";

// Echte Antwort als Gerüst, Regen je Fall gesetzt: jetzt ist 04:30 Uhr, die laufende Stunde beginnt um 04:00.
const JETZT = "2026-12-24T04:30:00+01:00";
const stundeAb = (i: number) => new Date(Date.parse("2026-12-24T04:00:00+01:00") + i * 3_600_000).toISOString();
const kurzfrist = (beginn_min: number | null, max_mm_h = 0): Regen => ({ schritt_min: 5, werte: Array(24).fill(0), beginn_min, ende_min: null, max_mm_h, quelle: "radar" });

function fall(regen: Regen | null, beginn: string | null, nass: Record<number, [number, number]> = {}): Kompakt {
  const basis = probe as unknown as Kompakt;
  const stunden = Array.from({ length: 24 }, (_, i) => ({ ...basis.stunden[0], zeit: stundeAb(i), regen_wahrsch: nass[i]?.[0] ?? 0, regen_mm: nass[i]?.[1] ?? 0 }));
  const lage = beginn ? [{ art: "niederschlag", beginn, laeuft: false } as Ereignis] : [];
  return { ...basis, zeit: JETZT, stunden, jetzt_index: 0, regen, lage };
}

describe("regenAb", () => {
  it("nimmt den Beginn der Meldung, auch wenn die Stunden später Regen sehen", () => {
    const d = fall(kurzfrist(110), "2026-12-24T06:20:00+01:00", { 2: [28, 0], 4: [80, 2.2] });
    expect(regenAb(d)).toEqual({ zeit: "2026-12-24T06:20:00+01:00", jetzt: false, prozent: null });
    expect(regenAbText(d)).toBe("Regen ab 06:20 Uhr");
  });
  it("sagt jetzt, wenn es laut Kurzfrist regnet", () => {
    expect(regenAbText(fall(kurzfrist(0, 0.7), "2026-12-24T06:20:00+01:00"))).toBe("Regen jetzt");
  });
  it("glaubt dem trockenen Radar mehr als der laufenden Stunde", () => {
    const d = fall(kurzfrist(null), null, { 0: [90, 0.4], 1: [90, 0.4], 9: [70, 0.1] });
    expect(regenAbText(d)).toBe("Regen ab 13 Uhr");
    expect(regenAb(d)!.prozent).toBe(70);
  });
  it("nimmt ohne Kurzfrist die Stunden", () => {
    expect(regenAbText(fall(null, null, { 0: [90, 0.4] }))).toBe("Regen jetzt");
  });
  it("bleibt leer, wenn es trocken bleibt", () => {
    expect(regenAbText(fall(kurzfrist(null), null))).toBe("");
  });
  it("sagt beim nächsten Regen dazu, dass noch ein Rest fällt", () => {
    const d = fall({ ...kurzfrist(0, 0.7), ende_min: 10 }, "2026-12-24T06:20:00+01:00");
    expect(hinweisUnter(d, d.lage![0])).toBe("Es regnet noch 10 Minuten");
    expect(hinweisUnter(fall(kurzfrist(110), null), d.lage![0])).toBe("Was kommt");
  });
  it("trennt heute von morgen", () => {
    expect(regenHeute(fall(kurzfrist(null), null, { 19: [80, 1] }))).not.toBeNull();
    expect(regenHeute(fall(kurzfrist(null), null, { 21: [80, 1] }))).toBeNull();
  });
  it("kürzt nur volle Stunden", () => {
    expect(beginnZeit({ zeit: "2026-12-24T08:00:00+01:00", jetzt: false, prozent: 80 }, "Europe/Berlin")).toBe("8");
  });
  it("erkennt ein paar nasse Minuten", () => {
    expect(kaumRegen(kurzfrist(null, 0.5))).toBe(true);
    expect(kaumRegen(kurzfrist(null, 0.1))).toBe(false);
    expect(kaumRegen(kurzfrist(30, 0.5))).toBe(false);
  });
});
