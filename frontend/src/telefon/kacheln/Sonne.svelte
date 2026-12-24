<script lang="ts">
  // Sonne: Bogen des Tages mit der Sonne an ihrer Stelle. 1x1 nächster Auf- oder Untergang, 2x1 beide Zeiten und
  // Tageslänge, 3x1 dazu die Zeit bis zum nächsten.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { sonnenwerte } from "../../kern/kachelwerte";
  import { uhr } from "../../kern/uhr.svelte";
  import { zeichneSonne } from "../../zeichnung/gestirne";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const MINUTE_MS = 60_000;
  const modus = zeichenmodus();
  const minute = $derived(Math.floor(uhr.jetzt.getTime() / MINUTE_MS)); // öfter ändert sich das Bild nicht
  const werte = $derived(sonnenwerte(daten, new Date(minute * MINUTE_MS)));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneSonne(werte, ...masse(kachel), modus())} />
{:else}
  <KKopf titel="Sonne" symbol="fa-sun" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
