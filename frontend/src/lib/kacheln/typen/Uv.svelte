<script lang="ts">
  // UV-Index jetzt, sein Tagesverlauf und wie lange Sonnenschutz nötig ist.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { uvwerte } from "../../../kern/kachelwerte";
  import { zeichneUv } from "../../../zeichnung/uv";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const werte = $derived(uvwerte(daten.kompakt!));
</script>

{#if werte}
  <Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneUv(werte, b, h, modus, false)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-sun"></i><div>keine Angabe</div></div>
{/if}
