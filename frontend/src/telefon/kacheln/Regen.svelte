<script lang="ts">
  // Regen der nächsten zwei Stunden (Radar vor Modell). Formen 1x1, 2x1, 3x1. Beginn und Ende kommen aus
  // kern/szene.ts, damit alle Kacheln dasselbe sagen.
  import type { KachelProps } from "../kachelprops";
  import { form, masse } from "../kachelprops";
  import { regenAbText } from "../../kern/rechnen";
  import { regenwerte } from "../../kern/szene";
  import { zeichneRegen } from "../../zeichnung/regen";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const groesse = $derived(masse(kachel));
  const werte = $derived(regenwerte(daten));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneRegen(werte, ...groesse, modus())} />
{:else}
  <KKopf titel="Regen" symbol="fa-umbrella" rechts={form(kachel) === "1x1" ? "" : regenAbText(daten)} />
  <div class="k-mitte"><div class="k-hinweis drei">keine Kurzfrist&shy;vorhersage</div></div>
{/if}

<style>
  /* In 1x1 braucht der Hinweis drei Zeilen */
  .k-hinweis.drei {
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
</style>
