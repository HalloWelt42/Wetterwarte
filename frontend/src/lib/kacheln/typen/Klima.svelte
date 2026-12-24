<script lang="ts">
  // Klimadiagramm: übliche Temperatur und üblicher Regen je Monat, der laufende Monat ist hinterlegt; unter dem Zeiger
  // stehen die Werte des Monats.
  import { hole } from "../../../kern/api";
  import { zeitzoneFuer } from "../../../kern/orte.svelte";
  import { uhr } from "../../../kern/uhr.svelte";
  import { teile } from "../../../kern/zeit";
  import { monatBei, zeichneKlimadiagramm } from "../../../zeichnung/jahr";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";

  let { ort }: { ort: string } = $props();

  interface Klima {
    monate: { kurz: string; temp: number | null; niederschlag: number | null }[];
    von: number | null;
    bis: number | null;
    jahresmittel_temp: number | null;
    jahresniederschlag: number | null;
  }

  let daten = $state.raw<Klima | null>(null);
  let zustand = $state<"laedt" | "ok" | "fehlt">("laedt");
  let marke = $state<number | null>(null);

  $effect(() => {
    if (!ort) return; // beim Start steht der Ort noch nicht fest
    let aktiv = true;
    zustand = "laedt";
    hole<Klima>(`/wetter/klima/${ort}`)
      .then((d) => {
        if (!aktiv) return;
        daten = d;
        zustand = "ok";
      })
      .catch(() => {
        if (aktiv) zustand = "fehlt";
      });
    return () => {
      aktiv = false;
    };
  });

  const werte = $derived(
    daten && {
      temp: daten.monate.map((m) => ({ name: m.kurz, wert: m.temp })),
      regen: daten.monate.map((m) => ({ name: m.kurz, wert: m.niederschlag })),
      jetzt: teile(uhr.jetzt, zeitzoneFuer(ort) || Intl.DateTimeFormat().resolvedOptions().timeZone).monat,
    },
  );
  const komma = (v: number | null | undefined) => (v == null ? "-" : String(v).replace(".", ","));
</script>

{#if zustand === "laedt"}
  <div class="kw-laden" aria-busy="true" aria-label="Lädt"><span class="sk" style="width: 55%"></span><span class="sk" style="width: 80%"></span></div>
{:else if zustand === "fehlt" || !werte}
  <div class="kw-leer"><i class="fa-solid fa-plug-circle-xmark"></i><div>Klimadaten gerade nicht erreichbar.</div></div>
{:else}
  <div class="klein-txt dimm jahr"><span>Jahr <b>{komma(daten?.jahresmittel_temp)}°</b>, <b>{komma(daten?.jahresniederschlag)}&nbsp;mm</b></span><span>{daten?.von} bis {daten?.bis}</span></div>
  <Zeichenflaeche
    ab={[420, 220]}
    zeichne={(b, h, modus) => zeichneKlimadiagramm(werte, b, h, modus, marke)}
    beiStelle={(anteil, b) => (marke = anteil === null ? null : monatBei(anteil, b))}
  />
{/if}

<style>
  /* Passt der Zeitraum nicht daneben, rutscht er in die zweite, verborgene Zeile */
  .jahr {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    column-gap: var(--a3);
    height: 1.5em;
    line-height: 1.5;
    overflow: hidden;
  }
  .jahr span {
    white-space: nowrap;
  }
  @container kachel (max-width: 150px) {
    .jahr {
      height: auto;
    }
    .jahr span:first-child {
      white-space: normal;
    }
    .jahr span:last-child {
      display: none;
    }
  }
</style>
