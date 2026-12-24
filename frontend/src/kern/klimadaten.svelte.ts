// Klimavergleich eines Orts für eine Komponente: lädt beim Anlegen und bei Ortswechsel, danach stündlich neu.
// Nur während der Komponenten-Initialisierung aufrufen (das Laden hängt am Lebenszyklus der Komponente).
import { holeKlimavergleich, STUNDE_MS, type Klimavergleich } from "./klimavergleich";
import { uhr } from "./uhr.svelte";

export interface Klimadaten {
  readonly zustand: "laedt" | "ok" | "fehlt";
  readonly daten: Klimavergleich | null;
}

export function nutzeKlimavergleich(ort: () => string): Klimadaten {
  let geladen = $state.raw<{ ort: string; daten: Klimavergleich } | null>(null);
  let fehlt = $state.raw<string | null>(null);
  const stunde = $derived(Math.floor(uhr.jetzt.getTime() / STUNDE_MS));

  $effect(() => {
    const o = ort();
    void stunde;
    if (!o) return;
    let aktiv = true;
    holeKlimavergleich(o)
      .then((daten) => {
        if (!aktiv) return;
        geladen = { ort: o, daten };
        fehlt = null;
      })
      .catch(() => {
        if (aktiv) fehlt = o;
      });
    return () => {
      aktiv = false;
    };
  });

  return {
    // Ein misslungener Abruf zur vollen Stunde lässt den letzten Stand stehen
    get zustand() {
      return geladen?.ort === ort() ? "ok" : fehlt === ort() ? "fehlt" : "laedt";
    },
    get daten() {
      return geladen?.ort === ort() ? geladen.daten : null;
    },
  };
}
