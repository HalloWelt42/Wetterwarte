<script lang="ts">
  // UV-Index: 1x1 Sonne, deren Strahlen mit dem Index wachsen; größer der Verlauf des Tages mit der Schutzzeit.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { uvwerte } from "../../kern/kachelwerte";
  import { zeichneUv } from "../../zeichnung/uv";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const werte = $derived(uvwerte(daten));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneUv(werte, ...masse(kachel), modus())} />
{:else}
  <KKopf titel="UV" symbol="fa-sun" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
