import { describe, expect, it } from "vitest";
import { dwdStand } from "./zeit";

describe("dwdStand", () => {
  it("schreibt den Stand des Wetterdienstes deutsch", () => {
    expect(dwdStand("2026-12-04 11:00 Uhr")).toBe("04.12., 11:00 Uhr");
  });
  it("lässt unbekannte Formen stehen", () => {
    expect(dwdStand("")).toBe("");
    expect(dwdStand("heute früh")).toBe("heute früh");
  });
});
