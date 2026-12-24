<script lang="ts">
  // Fläche für eine Zeichnung in einer Desktop-Kachel: misst sich selbst und lässt in ihrer Größe zeichnen. Erst ab
  // der Größe `ab` wächst auch die Schrift mit, darunter bekommt die Zeichnung schlicht weniger Platz.
  import type { Modus } from "../zeichnung/farben";
  import { klemme } from "../zeichnung/svg";
  import Zeichnung from "../zeichnung/Zeichnung.svelte";
  import { zeichenmodus } from "./stimmung";

  let {
    zeichne,
    ab,
    ganz = false,
    beiStelle,
  }: {
    zeichne: (breite: number, hoehe: number, modus: Modus, massstab: number) => string;
    ab: [breite: number, hoehe: number];
    /** Die ganze Kachel samt Kopf statt nur der Fläche darunter. */
    ganz?: boolean;
    /** Stelle unter dem Zeiger (0 links bis 1 rechts) und Breite der Zeichnung; null, wenn er weg ist. */
    beiStelle?: (anteil: number | null, breite: number) => void;
  } = $props();

  const GROESSTER_MASSSTAB = 1.6;

  let breite = $state(0);
  let hoehe = $state(0);
  const massstab = $derived(klemme(Math.min(breite / ab[0], hoehe / ab[1]), 1, GROESSTER_MASSSTAB));
  const svg = $derived(breite > 0 && hoehe > 0 ? zeichne(breite / massstab, hoehe / massstab, zeichenmodus(), massstab) : "");

  function zeige(e: PointerEvent): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    beiStelle?.((e.clientX - r.left) / r.width, breite / massstab);
  }
</script>

<div
  class={ganz ? "ganz" : "unten"}
  role="presentation"
  bind:clientWidth={breite}
  bind:clientHeight={hoehe}
  onpointermove={beiStelle ? zeige : undefined}
  onpointerleave={() => beiStelle?.(null, 0)}
>
  <Zeichnung {svg} />
</div>

<style>
  .ganz {
    position: absolute;
    inset: 0;
  }
  /* Bis an den Rand der Kachel: Die Zeichnungen bringen ihren Abstand selbst mit */
  .unten {
    flex: 1;
    min-height: 0;
    margin: 0 calc(-1 * var(--a4)) calc(-1 * var(--a3));
  }
</style>
