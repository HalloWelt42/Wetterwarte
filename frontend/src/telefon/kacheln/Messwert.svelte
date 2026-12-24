<script lang="ts">
  // Ein Messwert als Bild (Einstellung "groesse"): 1x1 der Wert jetzt, 2x1 mit den nächsten 18 Stunden, 3x1 mit zwei Tagen.
  import type { KachelProps } from "../kachelprops";
  import { form, masse } from "../kachelprops";
  import { einstellung } from "../../kern/gemeinsam";
  import { messwertbild } from "../../kern/kachelwerte";
  import { zeichneMesswert } from "../../zeichnung/messwerte";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";
  import { messwertVon } from "./messwerte";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const m = $derived(messwertVon(einstellung("messwert", kachel.conf, "groesse")));
  const werte = $derived(messwertbild(daten, m.art, form(kachel) === "3x1" ? 42 : 18));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneMesswert(werte, ...masse(kachel), modus())} />
{:else}
  <KKopf titel={m.kurz} symbol={m.symbol} />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
