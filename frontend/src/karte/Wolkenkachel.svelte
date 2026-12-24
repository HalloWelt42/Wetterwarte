<script lang="ts">
  // Wolken und Regen um einen Ort als Film der letzten drei Stunden, für Kacheln an Rechner und Telefon. Die Bilder
  // schneidet das Backend passend zu (Wolken und Regen schon übereinander), Land, Grenzen und Städte zeichnet
  // grund.ts. Der Film läuft nur, solange die Kachel zu sehen ist, und erst, wenn alle seine Bilder da sind; bis
  // dahin steht das neueste.
  import { onMount } from "svelte";
  import { uhrzeit } from "../kern/zeit";
  import { deckt, FILM_STUNDEN, holeRadar, holeWolken, type Radarliste, type Wolkenliste } from "./bilder";
  import { ladeEuropa, type Europa } from "./geo";
  import { zeichneDarueber, zeichneGrund, zoomFuer } from "./grund";
  import { zeitleiste, type Schritt } from "./zeitleiste";

  let { lon, lat, zone, massstab = 1, nacht = false }: { lon: number; lat: number; zone: string; massstab?: number; nacht?: boolean } = $props();

  const NEU_MS = 5 * 60_000;
  const TAKT_MS = 260;
  const HALT_MS = 2600; // so lange bleibt das neueste Bild stehen

  let radar = $state.raw<Radarliste | null>(null);
  let wolken = $state.raw<Wolkenliste | null>(null);
  let europa = $state.raw<Europa | null>(null);
  let fehler = $state(false);
  let breite = $state(0);
  let hoehe = $state(0);
  let sichtbar = $state(false);
  let bereit = $state(""); // Schlüssel des Films, dessen Bilder alle geladen sind
  let stelle = $state(-1); // -1: neuestes Bild

  const b = $derived(Math.round(breite / massstab));
  const h = $derived(Math.round(hoehe / massstab));
  const klein = $derived(b < 200);
  const da = $derived(!!wolken?.frames.length);
  const abgedeckt = $derived(!wolken || deckt(wolken.coords, lon, lat));
  const ausschnitt = $derived(b > 15 && h > 15 ? { lon, lat, zoom: zoomFuer(b), b: Math.min(b, 1200), h: Math.min(h, 1200) } : null);
  // Nur gemessene Schritte mit Wolkenbild: die Vorhersage zeigt die große Karte
  const film = $derived(
    zeitleiste(radar && deckt(radar.coords, lon, lat) ? radar.frames : [], wolken?.frames ?? [], { regen: true, wolken: true, rueckblickMin: FILM_STUNDEN * 60 }).filter(
      (s) => s.art === "gemessen" && s.wolken,
    ),
  );
  const url = (s: Schritt): string => {
    const a = ausschnitt!;
    const frage = new URLSearchParams({ lon: lon.toFixed(3), lat: lat.toFixed(3), zoom: String(a.zoom), b: String(a.b), h: String(a.h), dichte: devicePixelRatio * massstab > 1.3 ? "2" : "1" });
    if (s.regen) frage.set("regen", s.regen);
    return `/api/v1/wolken/ausschnitt/${s.wolken}.webp?${frage}`;
  };
  const urls = $derived(ausschnitt ? film.map(url) : []);
  const schluessel = $derived(urls.join());
  const nummer = $derived(stelle < 0 || stelle >= film.length ? film.length - 1 : stelle);
  const schritt = $derived(film[nummer]);
  const grund = $derived(europa && ausschnitt ? zeichneGrund(europa, ausschnitt) : "");
  const darueber = $derived(europa && ausschnitt ? zeichneDarueber(europa, ausschnitt) : "");

  function beobachte(knoten: HTMLElement) {
    const waechter = new IntersectionObserver(([e]) => (sichtbar = e.isIntersecting));
    waechter.observe(knoten);
    return { destroy: () => waechter.disconnect() };
  }

  onMount(() => {
    ladeEuropa().then((e) => (europa = e)).catch(() => undefined); // ohne Linien bleiben die Wolken
    const lade = async () => {
      const [w, r] = await Promise.allSettled([holeWolken(), holeRadar()]);
      if (w.status === "fulfilled") wolken = w.value;
      if (r.status === "fulfilled") radar = r.value;
      fehler = w.status === "rejected" && !wolken;
    };
    void lade();
    const takt = setInterval(() => void lade(), NEU_MS);
    return () => clearInterval(takt);
  });

  // Bilder des Films laden, sobald die Kachel zu sehen ist
  $effect(() => {
    const ziel = schluessel;
    const liste = urls;
    if (!sichtbar || !ziel || !abgedeckt || bereit === ziel || liste.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let aktiv = true;
    const lade = (u: string) =>
      new Promise<void>((fertig) => {
        const bild = new Image();
        bild.onload = bild.onerror = () => fertig();
        bild.src = u;
      });
    void Promise.all(liste.map(lade)).then(() => {
      if (aktiv) bereit = ziel;
    });
    return () => {
      aktiv = false;
    };
  });

  $effect(() => {
    if (!sichtbar || !bereit || bereit !== schluessel) {
      stelle = -1;
      return;
    }
    const anzahl = film.length;
    let i = anzahl - 1;
    let takt: ReturnType<typeof setTimeout>;
    const weiter = () => {
      i = (i + 1) % anzahl;
      stelle = i;
      takt = setTimeout(weiter, i === anzahl - 1 ? HALT_MS : TAKT_MS);
    };
    takt = setTimeout(weiter, HALT_MS);
    return () => clearTimeout(takt);
  });
</script>

<div class="wolkenfeld" class:mit-karte={da && abgedeckt} bind:clientWidth={breite} bind:clientHeight={hoehe} use:beobachte>
  {#if da && abgedeckt && schritt && ausschnitt}
    <div class="karte" style="width: {b}px; height: {h}px; transform: scale({massstab})">
      <div class="lage">{@html grund}</div>
      {#if bereit === schluessel}
        <!-- Alle Bilder liegen übereinander, sichtbar ist eins: so flackert nichts -->
        {#each urls as u, i (u)}<img src={u} alt="" draggable="false" class:weg={i !== nummer} />{/each}
      {:else}
        <img src={urls[nummer]} alt="" draggable="false" />
      {/if}
      <div class="lage">{@html darueber}</div>
      {#if nacht}<span class="nacht-grau"></span><span class="nacht-rot"></span>{/if}
      <span class="etikett">{#if !klein}Wolken{/if} <b>{uhrzeit(schritt.zeit, zone)}</b></span>
      {#if !klein && bereit === schluessel}<span class="balken"><i style="transform: scaleX({(nummer + 1) / film.length})"></i></span>{/if}
    </div>
  {:else if !abgedeckt || fehler || (wolken && !da)}
    <div class="hinweis">
      <i class="fa-solid {abgedeckt ? 'fa-plug-circle-xmark' : 'fa-map-location-dot'}"></i>
      <span>{abgedeckt ? "Wolkenbilder gerade nicht erreichbar" : "Für diesen Ort gibt es keine Wolkenbilder"}</span>
    </div>
  {:else}
    <span class="laedt" aria-busy="true"></span>
  {/if}
</div>

<style>
  .wolkenfeld {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: inherit;
  }
  .mit-karte {
    background: #0a1a2e;
  }
  .karte {
    position: relative;
    transform-origin: 0 0;
    isolation: isolate;
    font-family: "Barlow", system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .lage,
  .karte img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
  }
  .lage :global(svg) {
    display: block;
  }
  .weg {
    visibility: hidden;
  }
  .etikett {
    position: absolute;
    left: 6px;
    top: 6px;
    padding: 3px 7px;
    border-radius: 5px;
    background: rgb(7 16 28 / 0.74);
    color: #ffffff;
    font-size: 14.5px;
    line-height: 18px;
    font-weight: 600;
  }
  .balken {
    position: absolute;
    left: 6px;
    right: 6px;
    bottom: 6px;
    height: 5px;
    border-radius: 2.5px;
    background: rgb(7 16 28 / 0.6);
    overflow: hidden;
  }
  .balken i {
    display: block;
    height: 100%;
    background: #ffffff;
    transform-origin: 0 0;
  }
  .nacht-grau,
  .nacht-rot {
    position: absolute;
    inset: 0;
  }
  /* Nachtbetrieb: erst grau, dann rot abgetönt */
  .nacht-grau {
    background: #000000;
    mix-blend-mode: saturation;
  }
  .nacht-rot {
    background: #8c1d13;
    mix-blend-mode: multiply;
  }
  .nacht-rot ~ .etikett,
  .nacht-rot ~ .balken {
    background: rgb(10 1 1 / 0.74);
  }
  .nacht-rot ~ .etikett {
    color: #e0412f;
  }
  .nacht-rot ~ .balken i {
    background: #a8301f;
  }
  .hinweis {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px;
    text-align: center;
    font-size: 14px;
    line-height: 1.25;
    color: var(--text-2);
  }
  .hinweis i {
    color: var(--text-3);
    font-size: 18px;
  }
  .laedt {
    position: absolute;
    inset: 0;
    background: var(--flaeche-2);
  }
</style>
