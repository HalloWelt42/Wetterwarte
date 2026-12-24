<script lang="ts">
  // Luftqualitätsindex mit den gewählten Schadstoffen (Einstellung "schadstoffe"), gemessen an ihren Richtwerten.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { luftwerte } from "../../../kern/kachelwerte";
  import { zeichneLuft } from "../../../zeichnung/luft";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const werte = $derived(luftwerte(daten.kompakt!, conf.schadstoffe as string[] | undefined));
</script>

{#if werte}
  <Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneLuft(werte, b, h, modus, false)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-smog"></i><div>keine Angabe</div></div>
{/if}
