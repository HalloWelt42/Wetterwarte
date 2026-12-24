<script lang="ts">
  // Wolkenradar: Wolken und Regen der letzten drei Stunden um den Ort; ein Klick öffnet die große Karte.
  import Wolkenkachel from "../../../karte/Wolkenkachel.svelte";
  import { orteState } from "../../../kern/orte.svelte";
  import { gehe } from "../../route.svelte";

  let { ort }: { ort: string } = $props();

  const lage = $derived(orteState.liste.find((o) => o.slug === ort));
</script>

{#if lage}
  <div class="wolken">
    <button onclick={() => gehe("karte")} aria-label="Wolkenradar, große Karte öffnen" title="Große Karte öffnen">
      <Wolkenkachel lon={lage.lon} lat={lage.lat} zone="" />
    </button>
  </div>
{/if}

<style>
  .wolken {
    flex: 1;
    min-height: 0;
    position: relative;
    margin: 0 calc(-1 * var(--a4)) calc(-1 * var(--a3));
  }
  button {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 0 0 var(--r3) var(--r3);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    overflow: hidden;
  }
</style>
