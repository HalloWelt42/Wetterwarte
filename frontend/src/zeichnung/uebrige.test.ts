import { describe, expect, it } from "vitest";
import probe from "../telefon/lage/probe.json";
import { telefonKatalog } from "../kern/gemeinsam";
import { blitzwerte, luftwerte, messwertbild, mondwerte, pollenwerte, sonnenwerte, temperaturverlauf, uvwerte } from "../kern/kachelwerte";
import { abweichungWort, klimawerte, regenvergleich, type Klimavergleich } from "../kern/klimavergleich";
import type { Kompakt } from "../kern/kompakt";
import { zeichneBlitze } from "./blitze";
import type { Modus } from "./farben";
import { zeichneMond, zeichneSonne } from "./gestirne";
import { monatBei, zeichneJahr, zeichneKlimadiagramm, type Monatswert } from "./jahr";
import { istTagesverlauf, tagBei, zeichneKlima, zeichneKlimaregen } from "./klima";
import { zeichneLuft } from "./luft";
import { zeichneMesswert } from "./messwerte";
import { zeichnePollen } from "./pollen";
import { zeichneUv } from "./uv";
import { stelleBei, zeichneVerlauf } from "./verlauf";

const MODI: Modus[] = ["hell", "dunkel", "nacht"];
const FLAECHEN: [number, number][] = [[110, 60], [122, 122], [187, 106], [250, 122], [378, 122], [122, 378], [156, 254], [250, 250], [378, 378], [900, 172]];
const FEHLER = /NaN|undefined|Infinity|null/;
const d = (probe as unknown as { data?: Kompakt }).data ?? (probe as unknown as Kompakt);
const zeit = new Date(d.zeit);
const mit = (teil: Partial<Kompakt>): Kompakt => ({ ...d, ...teil });

function ueberall(zeichne: (b: number, h: number, modus: Modus) => string): void {
  for (const [b, h] of FLAECHEN) for (const modus of MODI) expect(zeichne(b, h, modus), `${b}x${h} ${modus}`).not.toMatch(FEHLER);
}

describe("Kacheln aus einer echten Antwort", () => {
  it("entstehen in jeder Größe ohne Rechenfehler", () => {
    ueberall((b, h, m) => zeichneSonne(sonnenwerte(d, zeit)!, b, h, m));
    ueberall((b, h, m) => zeichneMond(mondwerte(zeit, d.ort.zeitzone), b, h, m));
    ueberall((b, h, m) => zeichneUv(uvwerte(d)!, b, h, m) + zeichneUv(uvwerte(d)!, b, h, m, false));
    ueberall((b, h, m) => zeichneVerlauf(temperaturverlauf(d, 24), b, h, m, 3));
    for (const { wert } of telefonKatalog.typen.messwert.einstellungen.find((e) => e.schluessel === "groesse")!.optionen) {
      ueberall((b, h, m) => zeichneMesswert(messwertbild(d, wert, 24)!, b, h, m, 2));
    }
  });

  it("nennen nichts, wo die Quelle fehlt", () => {
    const leer = mit({ jetzt: null, tage: [], luft: null, blitze: null, pollen: null } as unknown as Partial<Kompakt>);
    expect(sonnenwerte(leer, zeit)).toBeNull();
    expect(uvwerte(leer)).toBeNull();
    expect(luftwerte(leer)).toBeNull();
    expect(blitzwerte(leer, 50, zeit)).toBeNull();
    expect(pollenwerte(leer, [])).toEqual([]);
  });
});

describe("Mond", () => {
  it("wird an jedem Tag eines Umlaufs gezeichnet", () => {
    for (let t = 0; t < 30; t++) for (const m of MODI) expect(zeichneMond(mondwerte(new Date(zeit.getTime() + t * 86_400_000), "Europe/Berlin"), 250, 122, m)).not.toMatch(FEHLER);
  });
});

describe("Luft", () => {
  const luft = (index: number) => ({ index, stufe: "Gut", schadstoffe: [{ schluessel: "o3", titel: "Ozon", wert: 54, einheit: "µg/m³" }, { schluessel: "no2", titel: "Stickstoffdioxid", wert: 400, einheit: "µg/m³" }] });
  it("zeigt nur gewählte Schadstoffe", () => {
    const w = luftwerte(mit({ luft: luft(18) } as unknown as Partial<Kompakt>), ["o3"])!;
    expect(w.stoffe.map((s) => s.name)).toEqual(["Ozon"]);
    expect(w.wort).toBe("gut");
  });
  it("hält jeden Index und volle Säulen aus", () => {
    for (const index of [0, 50, 100, 400]) ueberall((b, h, m) => zeichneLuft(luftwerte(mit({ luft: luft(index) } as unknown as Partial<Kompakt>))!, b, h, m));
  });
});

describe("Pollen", () => {
  const art = (schluessel: string, titel: string, heute: number, morgen: number) => ({ schluessel, titel, heute, morgen, uebermorgen: -1 });
  const p = mit({ pollen: { region: "Test", arten: [art("hasel", "Hasel", 1, 2), art("birke", "Birke", 3, 0), art("erle", "Erle", 0, 0)] } } as unknown as Partial<Kompakt>);
  it("stellt eigene Allergien voran, dann die stärksten", () => {
    expect(pollenwerte(p, ["Erle"]).map((x) => x.name)).toEqual(["Erle", "Birke", "Hasel"]);
    expect(pollenwerte(p, ["erle"])[0].allergie).toBe(true);
  });
  it("nennt den Tag danach nur, wenn es ihn gibt", () => {
    expect(pollenwerte(p, [])[0].danach).toBe(0);
    expect(pollenwerte(p, [], "morgen")[0].danach).toBeNull();
    expect(pollenwerte(p, [], "uebermorgen")[0].danach).toBeNull();
  });
  it("zeichnet jede Stufe", () => ueberall((b, h, m) => zeichnePollen(pollenwerte(p, ["Hasel"]), "morgen", b, h, m) + zeichnePollen(pollenwerte(p, [], "uebermorgen"), "", b, h, m)));
});

describe("Blitze", () => {
  const einschlag = (km: number, min: number) => ({ km, grad: 90, zeit: new Date(zeit.getTime() - min * 60_000).toISOString() });
  const lage = (anzahl_30: number) => mit({ blitze: { anzahl_30, anzahl_60: anzahl_30, naechster_km: 4, naechster_grad: 90, zuletzt: null, einschlaege: [einschlag(4.2, 1), einschlag(80, 5)] } } as unknown as Partial<Kompakt>);
  it("zählen nur im Umkreis und nennen den nächsten", () => {
    const w = blitzwerte(lage(2), 50, zeit)!;
    expect(w.anzahl).toBe("1");
    expect(w.naechster?.km).toBe("4,2");
  });
  it("machen eine gekürzte Liste als Untergrenze kenntlich", () => expect(blitzwerte(lage(900), 130, zeit)!.anzahl).toBe("2+"));
  it("entstehen mit und ohne Einschlag", () => {
    ueberall((b, h, m) => zeichneBlitze(blitzwerte(lage(2), 130, zeit)!, b, h, m) + zeichneBlitze(blitzwerte(lage(2), 1, zeit)!, b, h, m));
  });
});

describe("Klimavergleich", () => {
  const paar = (ist: number, ueblich: number) => ({ ist, ueblich });
  const v: Klimavergleich = {
    von: 2011, bis: 2025,
    monate: [{ jahr: 2026, monat: 11, temperatur: paar(3.9, 5.8), regen: null }, { jahr: 2026, monat: 12, temperatur: paar(3.75, 3.42), regen: paar(47.2, 39.4) }],
    tage: Array.from({ length: 60 }, (_, i) => ({ datum: new Date(Date.UTC(2026, 9, 26 + i)).toISOString().slice(0, 10), wert: i % 9 === 4 ? null : 5 + (i % 5), ueblich: 6, unten: 2, oben: 9 })),
  };
  it("nennt Abweichung und Anteil des laufenden Monats", () => {
    expect(klimawerte(v)).toMatchObject({ monat: "Dezember", abweichung: 0.3, wort: "wie üblich", zeitraum: "2011 bis 2025" });
    expect(regenvergleich(v)).toMatchObject({ monat: "Dezember", prozent: 120 });
    expect(regenvergleich(v)!.monate).toHaveLength(1);
    expect([abweichungWort(-0.7), abweichungWort(1.3), abweichungWort(3)]).toEqual(["etwas kälter", "wärmer", "viel wärmer"]);
  });
  it("bleibt ohne Aufzeichnung leer", () => {
    const leer = { ...v, monate: [], tage: [] };
    expect(klimawerte(leer)).toBeNull();
    expect(regenvergleich(leer)).toBeNull();
  });
  it("entsteht in jeder Größe, auch mit einem einzelnen Tag", () => {
    ueberall((b, h, m) => zeichneKlima(klimawerte(v)!, b, h, m, 5) + zeichneKlimaregen(regenvergleich(v)!, b, h, m));
    ueberall((b, h, m) => zeichneKlima(klimawerte({ ...v, tage: v.tage.slice(0, 1) })!, b, h, m));
  });
  it("findet den Tag unter dem Zeiger nur im Tagesverlauf", () => {
    expect(istTagesverlauf(378, 122)).toBe(false);
    expect(tagBei(0.5, 378, 122, 60)).toBeNull();
    expect(tagBei(1, 378, 250, 60)).toBe(59);
  });
});

describe("Jahresbilder", () => {
  const NAMEN = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const reihe = (wert: (i: number) => number | null): Monatswert[] => NAMEN.map((name, i) => ({ name, wert: wert(i), unten: wert(i), oben: wert(i) }));
  const art = { name: "Temperatur", einheit: "°", farbe: "temp", stellen: 1, jetzt: 12 } as const;
  it("entstehen mit Lücken, einem und gar keinem Monat", () => {
    for (const w of [(i: number) => (i === 3 ? null : i * 3 - 10), (i: number) => (i === 11 ? 4 : null), () => null, () => 0]) {
      ueberall((b, h, m) => zeichneJahr({ ...art, art: "linie", monate: reihe(w) }, b, h, m, 3) + zeichneJahr({ ...art, art: "saeulen", monate: reihe(w) }, b, h, m));
      ueberall((b, h, m) => zeichneKlimadiagramm({ temp: reihe(w), regen: reihe((i) => i * 7), jetzt: 12 }, b, h, m));
    }
  });
  it("lassen beim Ausdünnen den laufenden Monat stehen", () => {
    const bild = zeichneJahr({ ...art, art: "linie", monate: reihe((i) => i) }, 156, 254, "hell");
    expect(bild).toMatch(/>D<\/text>/);
    expect(bild).not.toMatch(/>N<\/text>/);
  });
  it("finden Monat und Stunde unter dem Zeiger", () => {
    expect([monatBei(0, 378), monatBei(1, 378)]).toEqual([0, 11]);
    expect([stelleBei(0, 378, 25), stelleBei(1, 378, 25)]).toEqual([0, 24]);
  });
});
