<script lang="ts">
  // Aktuell: der Himmel über dem Ort füllt die ganze Kachel, darauf Temperatur, Zustand und die gewählten Kennzahlen.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { jetztwerte } from "../../../kern/szene";
  import { uhr } from "../../../kern/uhr.svelte";
  import { zeichneJetzt } from "../../../zeichnung/jetzt";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const ALLE = ["feuchte", "wind", "druck", "sicht", "taupunkt", "bewoelkung"];
  const KOPF = 38; // px, so hoch ist der Kopf der Kachel über dem Bild
  const gewaehlt = $derived((conf.kennzahlen as string[] | undefined) ?? ALLE);
  const werte = $derived(jetztwerte(daten.kompakt!, new Date(uhr.bildzeit), ALLE.filter((k) => gewaehlt.includes(k))));
</script>

{#if werte}
  <div class="himmelbild"><Zeichenflaeche ganz ab={[370, 290]} zeichne={(b, h, modus, k) => zeichneJetzt(werte, b, h, modus, KOPF / k)} /></div>
{/if}
