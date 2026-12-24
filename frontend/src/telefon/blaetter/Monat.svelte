<script lang="ts">
  // Blatt zu den Klimakacheln: eigene Aufzeichnung gegen das Klimamittel, Tag für Tag und je Monat, für Temperatur
  // und Regen. Verglichen werden immer dieselben Tage; ohne Aufzeichnung keine Zahl.
  import type { KachelProps } from "../kachelprops";
  import { nutzeKlimavergleich } from "../../kern/klimadaten.svelte";
  import { abweichung, klimawerte, MONATE, regenvergleich } from "../../kern/klimavergleich";
  import { wertfarbe } from "../../zeichnung/farben";
  import { mitVorzeichen, zeichneKlima, zeichneKlimaregen } from "../../zeichnung/klima";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { zahl } from "../format";
  import { zeichenmodus } from "../zeichenmodus";
  import Begriffe from "./bausteine/Begriffe.svelte";
  import Hinweis from "./bausteine/Hinweis.svelte";
  import { klimamittel } from "./erklaerungen";

  let { daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const klima = nutzeKlimavergleich(() => daten.ort.slug);
  const d = $derived(klima.daten);
  const temperatur = $derived(d && klimawerte(d));
  const regen = $derived(d && regenvergleich(d));
  const monate = $derived(d ? [...d.monate].reverse() : []);

  const VERLAUF: [number, number] = [378, 280];
  const REIHE: [number, number] = [378, 180];
</script>

{#if klima.zustand === "laedt"}
  <div class="abschnitt" aria-busy="true">
    <div class="sk-stapel">
      <span class="sk" style="width: 100%; height: 240px"></span>
      <span class="sk" style="width: 100%; height: 150px"></span>
    </div>
  </div>
{:else if !d}
  <div class="abschnitt">
    <Hinweis titel="Klimadaten gerade nicht erreichbar" text="Der Vergleich mit dem Klimamittel lässt sich gerade nicht laden." />
  </div>
{:else if !temperatur && !regen}
  <div class="abschnitt">
    <Hinweis symbol="fa-hourglass-half" titel="Noch nichts zu vergleichen" text="Der Vergleich beginnt nach dem ersten vollen Tag der Aufzeichnung." />
  </div>
{:else}
  {#if temperatur}
    <div class="abschnitt">
      <div class="tafel bild"><Zeichnung svg={zeichneKlima(temperatur, ...VERLAUF, modus())} /></div>
    </div>
  {/if}
  {#if regen}
    <div class="abschnitt">
      <h3>Regen</h3>
      <div class="tafel bild"><Zeichnung svg={zeichneKlimaregen(regen, ...REIHE, modus())} /></div>
    </div>
  {/if}

  <div class="abschnitt">
    <h3>Monate einzeln</h3>
    <div class="zeilen">
      {#each monate as m, i (`${m.jahr}-${m.monat}`)}
        <div class="zeile" class:an={i === 0}>
          <div class="haupt">
            <b>{MONATE[m.monat - 1]} {m.jahr}</b>
            <small>
              {#if m.temperatur}{zahl(m.temperatur.ist, 1)}°, üblich {zahl(m.temperatur.ueblich, 1)}°{:else}keine Temperatur aufgezeichnet{/if}
            </small>
            <small>
              {#if m.regen}{zahl(m.regen.ist)} mm Regen, üblich {zahl(m.regen.ueblich)} mm{:else}kein Regen aufgezeichnet{/if}
            </small>
          </div>
          {#if m.temperatur}<span class="rechts"><span class="zahl-r" style="color: {wertfarbe('abw', abweichung(m.temperatur), modus(), true)}">{mitVorzeichen(abweichung(m.temperatur))}°</span></span>{/if}
        </div>
      {/each}
    </div>
  </div>

  <Begriffe liste={[klimamittel(d.von, d.bis)]} />
{/if}

<style>
  .bild {
    padding: 0;
    overflow: hidden;
  }
  .haupt small {
    display: block;
  }
</style>
