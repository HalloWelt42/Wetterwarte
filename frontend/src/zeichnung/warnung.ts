// Amtliche Warnungen: Die Fläche trägt die Warnfarbe, die Treppe zeigt die Stufe 1 bis 4, der Balken, wie viel der
// Zeit um ist. Mehrere Warnungen stehen untereinander, die höchste zuerst.
import { MARKIERT, TEXT_2, bildfarbe, type Modus } from "./farben";
import { absatz, kennung, klemme, text, umbruch, z, zeichnung } from "./svg";

export interface Warnwert {
  stufe: number;
  ereignis: string;
  zeitraum: string;
  beschreibung: string;
  /** Anteil der Dauer, der schon um ist; null, wenn die Warnung noch nicht gilt oder kein Ende hat. */
  lauf: number | null;
}

const FLAECHEN = ["#ffd21f", "#ff9410", "#d9281c", "#9a2aa0"];
const FLAECHEN_NACHT = ["#4a120d", "#7a1d14", "#a02a1c", "#e0412f"];
const FUGE = 6;
const ZEILE_MIN = 64;

// Stichwort im Namen der Warnung, Kurzname und Zeichen (Font Awesome). Das erste, das passt, gilt.
const ARTEN: [stichwort: RegExp, kurz: string, zeichen: string][] = [
  [/gewitter/i, "Gewitter", "\uf0e7"],
  [/orkan/i, "Orkan", "\uf72e"],
  [/sturm/i, "Sturm", "\uf72e"],
  [/böen|wind/i, "Windböen", "\uf72e"],
  [/schnee/i, "Schnee", "\uf2dc"],
  [/glätte|glatteis/i, "Glätte", "\uf7ad"],
  [/frost/i, "Frost", "\uf7ad"],
  [/nebel/i, "Nebel", "\uf75f"],
  [/hitze|uv/i, "Hitze", "\uf769"],
  [/regen|tauwetter/i, "Regen", "\uf740"],
];
const ZEICHEN_SONST = "\uf071";
const HAKEN = "\uf00c";

const zeichen = (x: number, y: number, code: string, g: number, farbe: string): string =>
  `<text x="${z(x)}" y="${z(y)}" text-anchor="middle" class="z-zeichen" style="font-size:${z(g)}px;fill:${farbe}">${code}</text>`;

function farbenVon(stufe: number, modus: Modus): [flaeche: string, tinte: string] {
  const i = klemme(Math.round(stufe), 1, 4) - 1;
  if (modus === "nacht") return [FLAECHEN_NACHT[i], i === 3 ? "#1a0302" : "#ff8a78"];
  return [FLAECHEN[i], i < 2 ? "#1c1300" : "#ffffff"];
}

function treppe(x: number, y: number, k: number, stufe: number, farbe: string): string {
  return [1, 2, 3, 4].map((n) => `<rect x="${z(x + (n - 1) * 9 * k)}" y="${z(y - n * 5 * k)}" width="${z(7 * k)}" height="${z(n * 5 * k)}" rx="1.5" fill="${farbe}" opacity="${n <= stufe ? 1 : 0.25}"/>`).join("");
}

/** Eine Warnung im Feld b mal h ab y0; weitere zählt, was darunter nicht mehr gezeigt wird. */
function warnfeld(w: Warnwert, y0: number, b: number, h: number, weitere: number, modus: Modus): string {
  const [flaeche, tinte] = farbenVon(w.stufe, modus);
  const [, kurz, code] = ARTEN.find(([wort]) => wort.test(w.ereignis)) ?? [null, w.ereignis, ZEICHEN_SONST];
  const id = kennung();
  const mehr = weitere > 0 ? `+${weitere}\u00a0weitere` : "";
  let bild = `<defs><clipPath id="${id}"><rect width="${z(b)}" height="${z(h)}" rx="6"/></clipPath></defs><g transform="translate(0 ${z(y0)})" clip-path="url(#${id})"><rect width="${z(b)}" height="${z(h)}" fill="${flaeche}"/>`;
  if (b < 200) {
    const g = klemme(h * 0.34, 20, 42);
    const hoch = h >= 88;
    const platz = b - (hoch ? 18 : 54);
    const zeit = umbruch(mehr || w.zeitraum, platz, 14.5, hoch ? 2 : 1);
    const kurzY = h - 17 - zeit.length * 17;
    bild += zeichen(hoch ? 34 : 24, hoch ? Math.min(h * 0.46, kurzY - 26) : h * 0.62, code, hoch ? g : 24, tinte);
    if (hoch) bild += treppe(b - 46, 32, 1, w.stufe, tinte);
    const x = hoch ? 10 : 46;
    bild += text(x, kurzY, kurz, 19, { dicke: 700, farbe: tinte, platz })
      + absatz(x, h - 13, zeit, 14.5, { farbe: tinte, platz });
  } else {
    const x = b < 300 ? 66 : 84;
    const mitBalken = h >= 104 && w.lauf !== null;
    const platz = b - x - 60;
    const g = b < 300 ? 18 : 21;
    const titel = umbruch(w.ereignis, platz, g, h >= 90 ? 2 : 1);
    const zeitplatz = b - x - 14;
    const zeit = umbruch(mehr ? `${w.zeitraum}, ${mehr}` : w.zeitraum, zeitplatz, 15, h >= 110 ? 2 : 1);
    const beschreibung = h >= 150 ? umbruch(w.beschreibung, b - 28, 14.5, Math.floor((h - 128) / 20)) : [];
    const block = titel.length * (g + 3) + 4 + zeit.length * 17.5 + (mitBalken ? 16 : 0);
    const start = beschreibung.length ? 16 : Math.max(8, (h - block) / 2);
    let y = start + g - 2;
    bild += zeichen(x / 2 + 2, start + block / 2 + 14, code, klemme(h * 0.42, 28, 46), tinte) + treppe(b - 48, start + 24, 1, w.stufe, tinte);
    for (const t of titel) {
      bild += text(x, y, t, g, { dicke: 700, farbe: tinte, platz });
      y += g + 3;
    }
    y += (zeit.length - 1) * 17.5;
    bild += absatz(x, y + 1, zeit, 15, { farbe: tinte, platz: zeitplatz });
    if (mitBalken) {
      const balken = (breite: number, deck: number) => `<rect x="${x}" y="${z(y + 13)}" width="${z(breite)}" height="7" rx="3.5" fill="${tinte}" opacity="${deck}"/>`;
      bild += balken(b - x - 14, 0.25) + balken(Math.max(7, (b - x - 14) * (w.lauf ?? 0)), 1);
    }
    beschreibung.forEach((t, i) => (bild += text(14, start + block + 34 + i * 20, t, 14.5, { farbe: tinte, platz: b - 28 })));
  }
  return `${bild}</g>`;
}

/** hinweis: Zeile unter "keine Warnung", etwa wenn es für den Ort keine amtlichen Warnungen gibt. */
export function zeichneWarnungen(liste: Warnwert[], hinweis: string, b: number, h: number, modus: Modus): string {
  if (!liste.length) {
    const g = klemme(h * 0.22, 14, 27);
    const flach = b >= 200;
    const [cx, cy] = flach ? [g + 18, h / 2] : [b / 2, h * 0.41];
    const platz = b - 2 * g - 46;
    const hinweiszeilen = umbruch(hinweis, platz, 14.5, 2);
    const wort = flach
      ? text(cx + g + 14, h / 2 + (hinweis ? -2 : 6), "keine Warnung", 17, { dicke: 600, platz }) + hinweiszeilen.map((t, i) => text(cx + g + 14, h / 2 + 18 + i * 17, t, 14.5, { farbe: TEXT_2, platz })).join("")
      : text(b / 2, h - 16, "keine Warnung", 15, { anker: "middle", dicke: 600, farbe: TEXT_2, platz: b - 14 });
    return zeichnung(b, h, `<circle cx="${z(cx)}" cy="${z(cy)}" r="${z(g)}" style="fill:${MARKIERT}"/>${zeichen(cx, cy + g * 0.37, HAKEN, g, bildfarbe("#38c98b", modus))}${wort}`, "keine Warnung");
  }
  const anzahl = Math.min(liste.length, Math.max(1, Math.floor((h + FUGE) / (ZEILE_MIN + FUGE))));
  const hoehe = (h - (anzahl - 1) * FUGE) / anzahl;
  const felder = liste.slice(0, anzahl).map((w, i) => warnfeld(w, i * (hoehe + FUGE), b, hoehe, i === anzahl - 1 ? liste.length - anzahl : 0, modus));
  return zeichnung(b, h, felder.join(""), liste.map((w) => `${w.ereignis}, Stufe ${w.stufe}, ${w.zeitraum}`).join("; "));
}
