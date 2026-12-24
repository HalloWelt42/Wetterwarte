<script lang="ts">
  // Temperatur der nächsten 24 Stunden; unter dem Zeiger steht der Wert der Stunde.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { temperaturverlauf } from "../../../kern/kachelwerte";
  import { stelleBei, zeichneVerlauf } from "../../../zeichnung/verlauf";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const VORAUS_H = 24;

  const werte = $derived(temperaturverlauf(daten.kompakt!, VORAUS_H));
  let marke = $state<number | null>(null);
</script>

<Zeichenflaeche
  ab={[420, 160]}
  zeichne={(b, h, modus) => zeichneVerlauf(werte, b, h, modus, marke)}
  beiStelle={(anteil, b) => (marke = anteil === null ? null : stelleBei(anteil, b, werte.reihe.length))}
/>
