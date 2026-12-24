<script lang="ts">
  // Einschläge der letzten 30 Minuten rund um den Ort.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { blitzwerte } from "../../../kern/kachelwerte";
  import { uhr } from "../../../kern/uhr.svelte";
  import { zeichneBlitze } from "../../../zeichnung/blitze";
  import { BLITZUMKREIS_KM } from "../masse";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const werte = $derived(blitzwerte(daten.kompakt!, BLITZUMKREIS_KM, uhr.jetzt));
</script>

{#if werte}
  <Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneBlitze(werte, b, h, modus)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-bolt"></i><div>keine Angabe</div></div>
{/if}
