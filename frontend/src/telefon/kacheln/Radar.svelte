<script lang="ts">
  // Wolkenradar: Wolken und Regen der letzten drei Stunden um den Ort (src/karte/Wolkenkachel.svelte). Formen 1x1, 2x2,
  // 3x2, 3x3. Tippen öffnet den Karten-Reiter (Hülle).
  import Wolkenkachel from "../../karte/Wolkenkachel.svelte";
  import { masse, type KachelProps } from "../kachelprops";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten, zone }: KachelProps = $props();

  const modus = zeichenmodus();
  let breite = $state(0);
</script>

<div class="flaeche" bind:clientWidth={breite}>
  {#if breite}<Wolkenkachel lon={daten.ort.lon} lat={daten.ort.lat} {zone} massstab={breite / masse(kachel)[0]} nacht={modus() === "nacht"} />{/if}
</div>

<style>
  .flaeche {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: inherit;
  }
</style>
