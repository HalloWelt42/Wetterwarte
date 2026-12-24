<script lang="ts">
  // Jetzt: der Himmel über dem Ort, darauf Temperatur, Zustand und Werte. Formen 1x1, 2x1, 3x1, 2x2, 3x2.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { jetztwerte } from "../../kern/szene";
  import { uhr } from "../../kern/uhr.svelte";
  import { zeichneJetzt } from "../../zeichnung/jetzt";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const KENNZAHLEN = ["wind", "feuchte", "druck", "sicht"];
  const modus = zeichenmodus();
  const groesse = $derived(masse(kachel));
  const werte = $derived(jetztwerte(daten, new Date(uhr.bildzeit), KENNZAHLEN));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneJetzt(werte, ...groesse, modus())} />
{:else}
  <KKopf titel="Jetzt" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
