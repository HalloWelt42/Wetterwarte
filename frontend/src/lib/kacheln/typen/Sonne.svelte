<script lang="ts">
  // Sonnenbahn des Tags mit Auf- und Untergang; nachts steht die Sonne unter dem Horizont.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { sonnenwerte } from "../../../kern/kachelwerte";
  import { uhr } from "../../../kern/uhr.svelte";
  import { zeichneSonne } from "../../../zeichnung/gestirne";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const werte = $derived(sonnenwerte(daten.kompakt!, uhr.jetzt));
</script>

{#if werte}
  <Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneSonne(werte, b, h, modus)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-sun"></i><div>Heute geht die Sonne hier nicht auf oder nicht unter.</div></div>
{/if}
