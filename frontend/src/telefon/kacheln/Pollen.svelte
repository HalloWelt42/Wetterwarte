<script lang="ts">
  // Pollen: die Pflanzen in der Farbe ihrer Belastung, eigene Allergien (Einstellung "allergien") zuerst und hinterlegt.
  // 1x1 zeigt die wichtigste, größere Kacheln so viele, wie lesbar hineinpassen.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { einstellung } from "../../kern/gemeinsam";
  import { pollenwerte } from "../../kern/kachelwerte";
  import { zeichnePollen } from "../../zeichnung/pollen";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const allergien = $derived(einstellung<string[]>("pollen", kachel.conf, "allergien") ?? []);
  const werte = $derived(pollenwerte(daten, allergien));
</script>

{#if werte.length}
  <Zeichnung fuellend svg={zeichnePollen(werte, "morgen", ...masse(kachel), modus())} />
{:else}
  <KKopf titel="Pollen" symbol="fa-seedling" />
  <div class="k-mitte"><div class="k-hinweis">{daten.pollen ? "keine Angabe" : "Pollenflug nur für Deutschland"}</div></div>
{/if}

<style>
  /* In 1x1 braucht der Hinweis drei Zeilen */
  .k-hinweis {
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
</style>
