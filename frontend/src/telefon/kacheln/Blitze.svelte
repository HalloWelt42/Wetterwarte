<script lang="ts">
  // Blitze der letzten 30 Minuten im gewählten Umkreis (Einstellung "umkreis"), von oben gesehen.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { einstellung } from "../../kern/gemeinsam";
  import { blitzwerte } from "../../kern/kachelwerte";
  import { uhr } from "../../kern/uhr.svelte";
  import { zeichneBlitze } from "../../zeichnung/blitze";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const MINUTE_MS = 60_000;
  const modus = zeichenmodus();
  const umkreis = $derived.by(() => {
    const wert = Number(einstellung<string>("blitze", kachel.conf, "umkreis"));
    return Number.isFinite(wert) && wert > 0 ? wert : Number(einstellung<string>("blitze", {}, "umkreis"));
  });
  const minute = $derived(Math.floor(uhr.jetzt.getTime() / MINUTE_MS));
  const werte = $derived(blitzwerte(daten, umkreis, new Date(minute * MINUTE_MS)));
</script>

{#if werte}
  <Zeichnung fuellend svg={zeichneBlitze(werte, ...masse(kachel), modus())} />
{:else}
  <KKopf titel="Blitze" symbol="fa-bolt" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{/if}
