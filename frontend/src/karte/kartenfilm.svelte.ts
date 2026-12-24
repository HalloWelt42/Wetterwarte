// Regen und Wolken auf einer MapLibre-Karte: lädt die Bildlisten im Takt, baut daraus die Zeitleiste und zeigt den
// gewählten Schritt. Rechner und Telefon rufen das einmal beim Aufbau ihrer Karte auf.
import type { Map as Karte } from "maplibre-gl";
import { untrack } from "svelte";
import { Abspieler } from "./abspieler.svelte";
import { FILM_STUNDEN, holeRadar, holeWolken, type Radarliste, type Wolkenliste } from "./bilder";
import { faerbeWolkenkarte, leereBilder, legeWolkenkarteAn, zeigeSchritt, zeigeWolkenkarte } from "./ebenen";
import type { Kartenfarben } from "./farben";
import { zeitleiste, type Schritt, type Wahl } from "./zeitleiste";

const TAKT_MS = 3 * 60_000;

export interface Umgebung {
  /** Karte, sobald ihr Stil geladen ist; vorher und nach dem Abbau undefined */
  karte: () => Karte | undefined;
  wahl: () => Wahl;
  farben: () => Kartenfarben;
  /** Eigenes Land und Meer unter den Wolken zeigen (nicht über einem Luftbild) */
  eigenerGrund: () => boolean;
  /** Ebene, unter der Regen, Wolken und Linien liegen */
  ueber: string;
  /** Nachtbetrieb: Wolken nur schwach, damit die Karte nicht blendet */
  nacht?: () => boolean;
}

export function kartenfilm(u: Umgebung) {
  let radar = $state.raw<Radarliste | null>(null);
  let wolken = $state.raw<Wolkenliste | null>(null);
  let fehlt = $state({ regen: false, wolken: false });

  const nacht = $derived(u.nacht?.() ?? false);
  const zeige = (s: Schritt | undefined): void => {
    const map = u.karte();
    if (map && s) zeigeSchritt(map, s, { radar: radar?.coords ?? null, wolken: wolken?.coords ?? null }, u.ueber, nacht);
  };
  const abspieler = new Abspieler(zeige);
  $effect(() => {
    void nacht;
    untrack(() => zeige(abspieler.aktuell));
  });

  /** Liste holen, solange die Ebene an ist, und alle drei Minuten auffrischen. */
  function halteFrisch(an: () => boolean, lade: () => Promise<void>): void {
    $effect(() => {
      if (!an() || !u.karte()) return;
      untrack(() => void lade());
      const takt = setInterval(() => void lade(), TAKT_MS);
      return () => clearInterval(takt);
    });
  }

  const stunden = $derived(Math.max(FILM_STUNDEN, Math.ceil(u.wahl().rueckblickMin / 60)));
  halteFrisch(
    () => u.wahl().regen && stunden > 0,
    async () => {
      try {
        radar = await holeRadar(stunden);
        fehlt.regen = false;
      } catch {
        fehlt.regen = !radar; // der alte Stand bleibt stehen
      }
    },
  );
  halteFrisch(
    () => u.wahl().wolken,
    async () => {
      try {
        wolken = await holeWolken();
        fehlt.wolken = !wolken.frames.length;
      } catch {
        fehlt.wolken = !wolken;
      }
    },
  );

  const schritte = $derived(zeitleiste(radar?.frames ?? [], wolken?.frames ?? [], u.wahl()));
  $effect(() => {
    const neu = schritte;
    const map = u.karte();
    if (!map) return;
    untrack(() => abspieler.uebernimm(neu));
    if (!neu.length) leereBilder(map);
  });

  $effect(() => {
    const map = u.karte();
    const [an, grund, farben] = [u.wahl().wolken, u.eigenerGrund(), u.farben()];
    if (!map) return;
    if (!an) return zeigeWolkenkarte(map, false, false);
    void legeWolkenkarteAn(map, farben, u.ueber)
      .catch(() => undefined) // ohne Linien bleiben die Wolken auf der Grundkarte
      .then(() => {
        if (u.karte() !== map) return;
        faerbeWolkenkarte(map, farben);
        zeigeWolkenkarte(map, u.wahl().wolken, u.eigenerGrund());
      });
  });

  $effect(() => () => abspieler.stoppe());

  return {
    abspieler,
    get radar() {
      return radar;
    },
    get wolken() {
      return wolken;
    },
    get fehlt() {
      return fehlt;
    },
  };
}
