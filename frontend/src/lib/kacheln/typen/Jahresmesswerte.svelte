<script lang="ts">
  // Jahresmesswerte: aufgezeichnete Monatswerte eines Orts (Einstellung "variable"), nach Jahren blätterbar. Der
  // laufende Monat ist hinterlegt, unter dem Zeiger stehen Mittel und Spanne des Monats.
  import { hole } from "../../../kern/api";
  import { zeitzoneFuer } from "../../../kern/orte.svelte";
  import { uhr } from "../../../kern/uhr.svelte";
  import { teile } from "../../../kern/zeit";
  import { monatBei, zeichneJahr, type Jahreswerte } from "../../../zeichnung/jahr";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";

  let { conf = {}, ort }: { conf?: Record<string, any>; ort: string } = $props();

  interface MonatWert {
    kurz: string;
    mittel: number | null;
    minimum: number | null;
    maximum: number | null;
    summe: number | null;
  }

  // Wie eine Messgröße gezeichnet wird; Mengen stehen als Summe des Monats, alles andere als Mittel.
  type Darstellung = Pick<Jahreswerte, "name" | "einheit" | "farbe" | "art" | "stellen"> & { menge?: boolean };
  const GROESSEN: Record<string, Darstellung> = {
    temperatur: { name: "Temperatur", einheit: "°", farbe: "temp", art: "linie", stellen: 1 },
    niederschlag: { name: "Regen", einheit: " mm", farbe: "#3f8cff", art: "saeulen", stellen: 0, menge: true },
    feuchte: { name: "Luftfeuchte", einheit: " %", farbe: "feuchte", art: "linie", stellen: 0 },
    wind: { name: "Wind", einheit: " km/h", farbe: "wind", art: "linie", stellen: 0 },
    druck: { name: "Luftdruck", einheit: " hPa", farbe: "#a78bfa", art: "linie", stellen: 0 },
    aqi: { name: "Luftgüte", einheit: "", farbe: "luft", art: "saeulen", stellen: 0 },
    pm2_5: { name: "Feinstaub PM2,5", einheit: " µg/m³", farbe: "#fb923c", art: "saeulen", stellen: 1 },
    pm10: { name: "Feinstaub PM10", einheit: " µg/m³", farbe: "#f97316", art: "saeulen", stellen: 1 },
    o3: { name: "Ozon", einheit: " µg/m³", farbe: "#60a5fa", art: "saeulen", stellen: 0 },
    no2: { name: "Stickstoffdioxid", einheit: " µg/m³", farbe: "#c084fc", art: "saeulen", stellen: 1 },
  };

  const variable = $derived(GROESSEN[conf.variable as string] ? (conf.variable as string) : "temperatur");
  const groesse = $derived(GROESSEN[variable]);
  const heute = $derived(teile(uhr.jetzt, zeitzoneFuer(ort) || Intl.DateTimeFormat().resolvedOptions().timeZone));

  let jahre = $state.raw<number[]>([]);
  let gewaehlt = $state<number | null>(null); // null: das laufende Jahr
  let monate = $state.raw<MonatWert[]>([]);
  let zustand = $state<"laedt" | "ok" | "fehlt">("laedt");
  let marke = $state<number | null>(null);

  const jahr = $derived(gewaehlt ?? heute.jahr);
  const erstes = $derived(Math.min(heute.jahr, ...jahre));

  $effect(() => {
    if (!ort) return; // beim Start steht der Ort noch nicht fest
    let aktiv = true;
    gewaehlt = null;
    jahre = [];
    hole<{ jahre: number[] }>(`/wetter/messjahre/${ort}`)
      .then((r) => {
        if (aktiv) jahre = r.jahre;
      })
      .catch(() => {}); // ohne Jahresliste bleibt das laufende Jahr, die Werte melden ihren Ausfall selbst
    return () => {
      aktiv = false;
    };
  });

  $effect(() => {
    if (!ort) return; // beim Start steht der Ort noch nicht fest
    let aktiv = true;
    zustand = "laedt";
    hole<{ monate: MonatWert[] }>(`/wetter/jahresmesswerte/${ort}?jahr=${jahr}&variable=${variable}`)
      .then((d) => {
        if (!aktiv) return;
        monate = d.monate;
        zustand = "ok";
      })
      .catch(() => {
        if (aktiv) zustand = "fehlt";
      });
    return () => {
      aktiv = false;
    };
  });

  const werte = $derived<Jahreswerte>({
    ...groesse,
    jetzt: jahr === heute.jahr ? heute.monat : 0,
    monate: monate.map((m) => (groesse.menge ? { name: m.kurz, wert: m.summe } : { name: m.kurz, wert: m.mittel, unten: m.minimum, oben: m.maximum })),
  });
  const leer = $derived(zustand === "ok" && !werte.monate.some((m) => m.wert !== null));
</script>

<div class="wahl">
  <span class="groesse dimm">{groesse.name}</span>
  <span class="jahre">
    <button onclick={() => (gewaehlt = jahr - 1)} disabled={jahr <= erstes} aria-label="Vorheriges Jahr"><i class="fa-solid fa-chevron-left"></i></button>
    <span class="tnum">{jahr}</span>
    <button onclick={() => (gewaehlt = jahr + 1)} disabled={jahr >= heute.jahr} aria-label="Nächstes Jahr"><i class="fa-solid fa-chevron-right"></i></button>
  </span>
</div>
{#if zustand === "fehlt"}
  <div class="kw-leer"><i class="fa-solid fa-plug-circle-xmark"></i><div>Messwerte gerade nicht erreichbar.</div></div>
{:else if leer}
  <div class="kw-leer"><i class="fa-solid fa-hourglass-half"></i><div>Für {jahr} ist nichts aufgezeichnet.</div></div>
{:else if monate.length}
  <Zeichenflaeche
    ab={[420, 220]}
    zeichne={(b, h, modus) => zeichneJahr(werte, b, h, modus, marke)}
    beiStelle={(anteil, b) => (marke = anteil === null ? null : monatBei(anteil, b))}
  />
{:else}
  <div class="kw-laden" aria-busy="true" aria-label="Lädt"><span class="sk" style="width: 55%"></span><span class="sk" style="width: 80%"></span></div>
{/if}

<style>
  .wahl {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    font-size: 0.85rem;
  }
  .groesse {
    flex: 1 0 auto;
  }
  .jahre {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  button {
    width: 22px;
    height: 24px;
    border: 0;
    border-radius: var(--r1);
    background: none;
    color: var(--text-2);
    font-size: 0.7rem;
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    color: var(--text);
    background: var(--flaeche-3);
  }
  button:disabled {
    opacity: 0.3;
    cursor: default;
  }
</style>
