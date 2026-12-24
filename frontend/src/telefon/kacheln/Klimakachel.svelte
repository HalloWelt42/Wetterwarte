<script lang="ts">
  // Gemeinsame Hülle der Klimakacheln: lädt den Vergleich und zeigt Laden, Ausfall und fehlende Aufzeichnung.
  import type { TelefonKachel } from "../../kern/gemeinsam";
  import { nutzeKlimavergleich } from "../../kern/klimadaten.svelte";
  import type { Klimavergleich } from "../../kern/klimavergleich";
  import type { Modus } from "../../zeichnung/farben";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { masse } from "../kachelprops";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let {
    kachel,
    ort,
    titel,
    symbol,
    zeichne,
  }: {
    kachel: TelefonKachel;
    ort: string;
    titel: string;
    symbol: string;
    /** null, wenn noch nichts zu vergleichen ist. */
    zeichne: (v: Klimavergleich, masse: [number, number], modus: Modus) => string | null;
  } = $props();

  const modus = zeichenmodus();
  const klima = nutzeKlimavergleich(() => ort);
  const svg = $derived(klima.daten && zeichne(klima.daten, masse(kachel), modus()));
</script>

{#if svg}
  <Zeichnung fuellend {svg} />
{:else}
  <KKopf {titel} {symbol} />
  {#if klima.zustand === "laedt"}
    <div class="k-mitte" aria-busy="true"><span class="sk" style="width: 74px; height: 30px"></span></div>
  {:else}
    <div class="k-mitte"><div class="k-hinweis">{klima.zustand === "fehlt" ? "Klimadaten nicht erreichbar" : "noch kein voller Tag aufgezeichnet"}</div></div>
  {/if}
{/if}

<style>
  /* In 1x1 braucht der Hinweis drei Zeilen */
  .k-hinweis {
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
</style>
