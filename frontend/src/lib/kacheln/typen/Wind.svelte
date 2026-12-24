<script lang="ts">
  // Wind als Kompass, Windsack oder Baum (Einstellung "ansicht"). In einer hohen Kachel trägt die Zeichnung alle
  // Werte selbst, in einer flachen steht das Bild links und die Werte als Schrift daneben, damit sie lesbar bleiben.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import { zeichenmodus } from "../../stimmung";
  import { tipp } from "../../tipp";
  import { begriffe } from "../../../kern/begriffe";
  import { zeichneWind, type Windansicht } from "../../../zeichnung/wind";
  import Zeichnung from "../../../zeichnung/Zeichnung.svelte";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, ort, daten }: { conf?: Record<string, any>; ort: string; daten: OrtDaten } = $props();

  const HOCH_AB = 180; // px; darunter wäre die Schrift in der Zeichnung zu klein

  let breite = $state(0);
  let hoehe = $state(0);
  const jetzt = $derived(daten.basis!.aktuell);
  const ansicht = $derived<Windansicht>(conf.ansicht ?? "kompass");
  const werte = $derived({ wind: jetzt.wind, boeen: jetzt.boeen, grad: jetzt.windGrad });
  const hoch = $derived(Math.min(breite, hoehe) >= HOCH_AB);
</script>

<div class="platz" class:schmal={breite < 170} bind:clientWidth={breite} bind:clientHeight={hoehe}>
  {#if hoch}
    <Zeichnung svg={zeichneWind(ansicht, werte, "L", zeichenmodus())} />
  {:else if hoehe > 0}
    <div class="bild"><Zeichnung svg={zeichneWind(ansicht, werte, "bild", zeichenmodus())} /></div>
    <div class="werte">
      <div class="zahl"><b>{jetzt.wind}</b> <span class="dimm">km/h</span></div>
      <div class="klein-txt"><span use:tipp={begriffe.boeen}>Böen</span> <b class="tnum">{jetzt.boeen}</b></div>
      <div class="klein-txt dimm">aus {jetzt.windRichtung}</div>
    </div>
  {/if}
</div>

<style>
  .platz {
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--a3);
  }
  .bild {
    flex: none;
    height: 100%;
    max-width: 50%;
    aspect-ratio: 1;
  }
  .werte {
    min-width: 0;
    line-height: 1.25;
    white-space: nowrap;
  }
  .zahl b {
    font-size: 1.6rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .schmal {
    gap: var(--a2);
  }
  .schmal .bild {
    max-width: 40%;
  }
  .schmal .zahl b {
    font-size: 1.3rem;
  }
  .schmal .zahl span {
    font-size: 0.8rem;
  }
</style>
