<script lang="ts">
  // Pollenflug für heute, morgen oder übermorgen; eigene Allergien (Einstellung "allergien") stehen vorn und hinterlegt.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { pollenwerte, type Pollentag } from "../../../kern/kachelwerte";
  import { wochentagKurz } from "../../../kern/zeit";
  import { zeichnePollen } from "../../../zeichnung/pollen";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const TAGE: { tag: Pollentag; titel: string; danach: string }[] = [
    { tag: "heute", titel: "Heute", danach: "morgen" },
    { tag: "morgen", titel: "Morgen", danach: "danach" },
    { tag: "uebermorgen", titel: "Übermorgen", danach: "" },
  ];

  // In schmalen Kacheln steht statt "Übermorgen" der Wochentag, in sehr schmalen steht überall einer
  const wochentag = (i: number) => (daten.kompakt!.tage[i] ? wochentagKurz(daten.kompakt!.tage[i].datum, "UTC") : TAGE[i].titel);

  let wahl = $state(TAGE[0]);
  const werte = $derived(pollenwerte(daten.kompakt!, (conf.allergien as string[]) ?? [], wahl.tag));
</script>

{#if werte.length}
  <div class="tage" title={daten.kompakt!.pollen?.region}>
    {#each TAGE as t, i (t.tag)}
      <button class:aktiv={wahl.tag === t.tag} aria-pressed={wahl.tag === t.tag} aria-label={t.titel} onclick={() => (wahl = t)}><span class="lang">{t.titel}</span><span class="kurz">{i === 2 ? wochentag(i) : t.titel}</span><span class="mini">{wochentag(i)}</span></button>
    {/each}
  </div>
  <Zeichenflaeche ab={[250, 200]} zeichne={(b, h, modus) => zeichnePollen(werte, wahl.danach, b, h, modus)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-seedling"></i><div>{daten.kompakt!.pollen ? "keine Angabe" : "Pollenflug gibt es nur für Deutschland."}</div></div>
{/if}

<style>
  .kurz,
  .mini {
    display: none;
  }
  @container kachel (max-width: 230px) {
    .lang {
      display: none;
    }
    .kurz {
      display: inline;
    }
  }
  @container kachel (max-width: 150px) {
    .kurz {
      display: none;
    }
    .mini {
      display: inline;
    }
  }
  .tage {
    display: flex;
    gap: 2px;
    margin-bottom: var(--a1);
  }
  button {
    flex: 1;
    min-width: 0;
    padding: 4px 2px;
    border: 0;
    border-radius: var(--r1);
    background: none;
    color: var(--text-2);
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }
  button:hover {
    color: var(--text);
  }
  .aktiv {
    background: var(--flaeche-3);
    color: var(--text);
    font-weight: 600;
  }
</style>
