import { describe, expect, it } from "vitest";
import { taupunktWort } from "./worte";

describe("taupunktWort", () => {
  it("nennt feuchte Winterluft nicht trocken (0 °C, Taupunkt -1 °C, 91 % Feuchte)", () => {
    expect(taupunktWort(-1, 0)).toBe("Nebel möglich");
  });
  it("sagt bei großem Abstand trockene Luft", () => {
    expect(taupunktWort(-8, 12)).toBe("trockene Luft");
  });
  it("sagt bei kühler Luft mit mittlerem Abstand nicht schwül", () => {
    expect(taupunktWort(4, 12)).toBe("nicht schwül");
  });
  it("behält die Schwüle-Stufen ab 10 °C Taupunkt", () => {
    expect(taupunktWort(12, 20)).toBe("angenehm");
    expect(taupunktWort(20, 28)).toBe("schwül");
    expect(taupunktWort(23, 30)).toBe("drückend schwül");
  });
});
