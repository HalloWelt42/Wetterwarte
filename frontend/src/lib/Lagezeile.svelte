<script lang="ts">
  // Ein Satz zur Lage am gewählten Ort, derselbe wie am Telefon. Die Zeile steht immer da, damit nichts springt.
  import { uhr } from "../kern/uhr.svelte";
  import { wertfarbe } from "../zeichnung/farben";
  import { lagebild } from "../telefon/lage/lagebild";
  import { nutzeOrtDaten } from "./ortdaten.svelte";
  import { zeichenmodus } from "./stimmung";
  import { wetter } from "./wetter.svelte";

  const daten = nutzeOrtDaten(() => wetter.slug, ["kompakt/basis"]);
  const satz = $derived(daten.kompakt ? (lagebild(daten.kompakt, new Date(uhr.bildzeit))?.satz ?? []) : []);
</script>

<p class="lagezeile">
  {#each satz as teil}<span style:color={teil.temp === undefined ? null : wertfarbe("temp", teil.temp, zeichenmodus(), true)} class:temp={teil.temp !== undefined}>{teil.text}</span>{/each}
</p>

<style>
  .lagezeile {
    margin: 0;
    width: 100%;
    min-height: 1.4em;
    line-height: 1.4;
    opacity: 0.8; /* erbt die Schriftfarbe, damit sie auch über dem Bild der Atmosphäre passt */
  }
</style>
