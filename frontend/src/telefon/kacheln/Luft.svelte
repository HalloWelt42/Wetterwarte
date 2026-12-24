<script lang="ts">
  // Luft: europäischer Luftqualitätsindex als Teilchen in der Kachel, größer dazu die Schadstoffe im Verhältnis zum Richtwert.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { luftwerte } from "../../kern/kachelwerte";
  import { zeichneLuft } from "../../zeichnung/luft";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const werte = $derived(luftwerte(daten));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneLuft(werte, ...masse(kachel), modus())} />
{:else}
  <KKopf titel="Luft" symbol="fa-lungs" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
