<script lang="ts">
  // Regen der nächsten zwei Stunden; unter dem Zeiger steht die Stärke zu dieser Zeit.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { regenwerte } from "../../../kern/szene";
  import { schrittBei, zeichneRegen } from "../../../zeichnung/regen";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const werte = $derived(regenwerte(daten.kompakt!));
  let marke = $state<number | null>(null);
</script>

{#if werte}
  <Zeichenflaeche
    ab={[300, 140]}
    zeichne={(b, h, modus) => zeichneRegen(werte, b, h, modus, marke)}
    beiStelle={(anteil, b) => (marke = anteil === null ? null : schrittBei(anteil, b, werte.werte.length))}
  />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-umbrella"></i><div>Für diesen Ort gibt es keine Kurzfristvorhersage.</div></div>
{/if}
