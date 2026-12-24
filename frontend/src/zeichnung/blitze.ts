// Blitze: der Umkreis von oben, jeder Einschlag dort, wo er war. Frische leuchten, ältere verblassen.
import { bildfarbe, FELD, mische, TEXT, TEXT_2, TEXT_3, type Modus } from "./farben";
import { eingepasst, istSchmal, mittig } from "./bausteine";
import { kennung, kreisPunkt, text, z, zeile } from "./svg";

export interface Blitzwerte {
  umkreis: number;
  /** alt: Minuten seit dem Einschlag. */
  liste: { km: number; grad: number; alt: number }[];
  /** "12" oder "200+", wenn nicht alle geliefert wurden. */
  anzahl: string;
  naechster: { km: string; nah: number; lage: string } | null;
  zuletzt: string;
}

const FENSTER_MIN = 30;
const HOECHSTENS = 80;
const BLITZ = "M2,-9 L-5,1 H-0.5 L-3,9 L6,-2 H1 L4,-9 Z";

function gefahr(km: number, modus: Modus): string {
  const farbe = bildfarbe(km < 10 ? "#ff4b3a" : km < 30 ? "#ff9d2e" : "#ffd84a", modus);
  return modus === "hell" ? mische(farbe, "#000000", 0.35) : farbe;
}

function rundblick(w: Blitzwerte, cx: number, cy: number, r: number, k: number, modus: Modus): string {
  const id = kennung();
  let bild = `<defs><clipPath id="${id}"><circle cx="${z(cx)}" cy="${z(cy)}" r="${z(r)}"/></clipPath></defs><circle cx="${z(cx)}" cy="${z(cy)}" r="${z(r)}" style="fill:${FELD}"/>`
    + `<g fill="none" opacity=".45" style="stroke:${TEXT_3}"><circle cx="${z(cx)}" cy="${z(cy)}" r="${z(r / 2)}"/><path d="M${z(cx - r)},${z(cy)} h${z(2 * r)} M${z(cx)},${z(cy - r)} v${z(2 * r)}"/></g>`
    + `<g clip-path="url(#${id})"><path class="z-strahlen z-schnell" style="transform-origin:${z(cx)}px ${z(cy)}px;fill:${TEXT_2}" d="M${z(cx)},${z(cy)} V${z(cy - r)} A${z(r)},${z(r)} 0 0 1 ${z(cx + r * 0.6)},${z(cy - r * 0.8)} Z" opacity=".13"/></g>`;
  // Die frischesten zuletzt, damit sie oben liegen
  for (const [i, e] of [...w.liste].sort((a, b) => a.alt - b.alt).slice(0, HOECHSTENS).reverse().entries()) {
    const [x, y] = kreisPunkt(cx, cy, (e.km / w.umkreis) * r, e.grad);
    const frisch = 1 - Math.min(1, e.alt / FENSTER_MIN);
    const farbe = modus === "hell" ? mische("#c98a3a", "#e03a00", frisch) : mische(bildfarbe("#ff9d2e", modus), bildfarbe("#fff04a", modus), frisch);
    bild += `<path${e.alt < 5 ? ` class="z-blitz" style="animation-delay:-${z((i * 0.37) % 2, 2)}s"` : ""} transform="translate(${z(x)} ${z(y)}) scale(${z(k * (0.55 + frisch * 0.6), 2)})" d="${BLITZ}" fill="${farbe}" opacity="${z(0.35 + frisch * 0.65, 2)}"/>`;
  }
  return `${bild}<circle cx="${z(cx)}" cy="${z(cy)}" r="${z(3 + k)}" style="fill:${TEXT}"/>`;
}

const ringe = (w: Blitzwerte, cx: number, cy: number, r: number): string =>
  text(cx + 5, cy - r / 2 + 15, Math.round(w.umkreis / 2), 13.5, { farbe: TEXT_2, klasse: "z-hof", platz: 34 })
  + text(cx + 5, cy - r + 16, `${w.umkreis} km`, 13.5, { farbe: TEXT_2, klasse: "z-hof", platz: 56 });

export function zeichneBlitze(w: Blitzwerte, b: number, h: number, modus: Modus): string {
  const n = w.naechster;
  const name = n ? `${w.anzahl} Blitze, nächster ${n.km} km` : "Keine Blitze in der Nähe";
  const farbe = n ? gefahr(n.nah, modus) : TEXT_2;
  if (istSchmal(b, h)) {
    return eingepasst(b, h, [122, 122], name, (B, H) => mittig(B, H, rundblick(w, 61, 50, 45, 0.62, modus)
      + (n ? zeile(61, 114, [[n.km, 19, { dicke: 700, farbe, fest: true }], ["km weg", 15, { dicke: 600, platz: 60 }]], "middle") : text(61, 114, "keine Blitze", 15, { anker: "middle", dicke: 600, platz: 112 }))));
  }
  if (b < h * 1.35) {
    return eingepasst(b, h, [250, 250], name, (B, H) => {
      const r = Math.min(B / 2 - 27, (H - 42) / 2 - 6);
      const [cx, cy] = [B / 2, r + 10];
      const unten = n
        ? zeile(10, H - 14, [["nächster", 15, { farbe: TEXT_2, platz: 66 }], [n.km, 21, { dicke: 700, farbe, fest: true }], ["km", 15, { farbe: TEXT_2 }]])
          + zeile(B - 10, H - 14, [[w.anzahl, 21, { dicke: 700, fest: true }], ["in 30 min", 15, { farbe: TEXT_2, platz: 66 }]], "end")
        : text(B / 2, H - 14, "keine Blitze in 30 Minuten", 15, { anker: "middle", farbe: TEXT_2, platz: B - 20 });
      return rundblick(w, cx, cy, r, 1, modus) + ringe(w, cx, cy, r) + unten;
    });
  }
  return eingepasst(b, h, [250, 122], name, (B, H) => {
    const r = Math.min(H / 2 - 8, (B - 142) / 2);
    const x = 2 * r + 24;
    const platz = B - x - 10;
    const y = H / 2;
    const seite = n
      ? text(x, y - 27, "nächster", 14.5, { farbe: TEXT_2, platz })
        + zeile(x - 1, y + 6, [[n.km, 34, { dicke: 700, farbe, fest: true }], ["km", 15, { farbe: TEXT_2 }]])
        + text(x, y + 27, n.lage, 14.5, { dicke: 600, platz })
        + text(x, y + 47, `${w.anzahl} in 30 min`, 14.5, { farbe: TEXT_2, platz })
      : text(x, y - 3, "keine Blitze", 17, { dicke: 700, platz }) + text(x, y + 18, `im Umkreis ${w.umkreis} km`, 13.5, { farbe: TEXT_2, platz });
    return rundblick(w, r + 10, y, r, 0.72, modus) + seite;
  });
}
