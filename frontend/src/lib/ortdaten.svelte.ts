// Pro-Widget-Datenfassade: liefert die Wetter-Scheiben fuer EINEN Ort, indem sie die
// passenden Datenquellen abonniert. Jedes Widget ruft das mit seinem eigenen Ort auf -
// dank Dedup in datenquelle.svelte.ts teilen sich Kacheln desselben Ortes die Abrufe.
//
// Als Funktion mit $effect: nur waehrend der Komponenten-Initialisierung aufrufen
// (dann haengt das Abo am Lebenszyklus der Kachel und wird beim Entfernen geloest).
import { abonniere, gibFrei, type Quelle, type Zustand } from "../kern/datenquelle.svelte";
import type { Bereich, Kompakt } from "../kern/kompakt";
import type { Aktuell, Blitze, Luft, Nowcast, Pollen, Stunde, Tag, Warnung } from "./typen";

interface Basis {
  ort: { name: string; region: string };
  aktuell: Aktuell;
  stunden: Stunde[];
  tage: Tag[];
  sonne: { aufgang: string; untergang: string };
  nowcast: Nowcast | null;
}

/** Ein Datenbereich. "kompakt/..." ist die gemeinsame Antwort für Zeichnungen (kern/szene.ts); der Teil hinter dem
 *  Strich sagt, wessen Zustand für die Kachel zählt. */
export type BereichName = "basis" | "warnungen" | "blitze" | "luft" | "pollen" | "kompakt/basis" | "kompakt/warnungen" | "kompakt/blitze" | "kompakt/luft" | "kompakt/pollen";

const quelleVon = (bereich: BereichName): string => bereich.split("/")[0];
const teilVon = (bereich: BereichName): string | undefined => bereich.split("/")[1];

export interface OrtDaten {
  readonly basis: Basis | null;
  readonly warnungen: Warnung[] | null;
  readonly blitze: Blitze | null;
  readonly luft: Luft | null;
  readonly pollen: Pollen | null;
  readonly kompakt: Kompakt | null;
  readonly geladen: boolean;
  /** Zustand eines Bereichs (laedt, ok, alt, fehlt); nicht abonnierte gelten als ok. */
  zustand(bereich: BereichName): Zustand;
  /** Zeitpunkt der Daten eines Bereichs (ISO) oder null. */
  stand(bereich: BereichName): string | null;
}

/** Daten eines Orts für eine Kachel. `bereiche` nennt, was die Kachel braucht (aus dem Katalog);
 *  nur diese werden abonniert. */
export function nutzeOrtDaten(ort: () => string, bereiche: readonly BereichName[]): OrtDaten {
  let quellen = $state<Record<string, Quelle>>({});
  const namen = [...new Set(bereiche.map(quelleVon))];

  /** Eigener Zustand eines Teils in der gemeinsamen Antwort. */
  function teil(bereich: BereichName): Bereich | undefined {
    const name = teilVon(bereich);
    const daten = quellen[quelleVon(bereich)]?.data as Kompakt | null | undefined;
    return name && daten ? daten.bereiche[name as keyof Kompakt["bereiche"]] : undefined;
  }

  $effect(() => {
    const o = ort();
    if (!o) {
      quellen = {};
      return;
    }
    const neu: Record<string, Quelle> = {};
    for (const b of namen) neu[b] = abonniere(b, o);
    quellen = neu;
    return () => {
      for (const b of namen) gibFrei(b, o);
    };
  });

  return {
    get basis() {
      return (quellen.basis?.data ?? null) as Basis | null;
    },
    get warnungen() {
      return (quellen.warnungen?.data ?? null) as Warnung[] | null;
    },
    get blitze() {
      return (quellen.blitze?.data ?? null) as Blitze | null;
    },
    get luft() {
      return (quellen.luft?.data ?? null) as Luft | null;
    },
    get pollen() {
      return (quellen.pollen?.data ?? null) as Pollen | null;
    },
    get kompakt() {
      return (quellen.kompakt?.data ?? null) as Kompakt | null;
    },
    get geladen() {
      return quellen.basis?.data != null;
    },
    zustand(bereich: BereichName): Zustand {
      const q = quellen[quelleVon(bereich)];
      if (!q) return bereiche.includes(bereich) ? "laedt" : "ok";
      return q.zustand === "ok" ? (teil(bereich)?.status ?? "ok") : q.zustand;
    },
    stand(bereich: BereichName): string | null {
      return teil(bereich)?.stand ?? quellen[quelleVon(bereich)]?.stand ?? null;
    },
  };
}
