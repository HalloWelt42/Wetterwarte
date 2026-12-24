<script lang="ts">
  // Seite Lage (HELF-335): zuerst ein Satz, was los ist und was kommt, dann das Wetter jetzt, was gerade gilt,
  // ein Ausblick in wenigen Schritten und nur die Werte, die auffallen. Texte aus lage/lagebild.ts.
  import { uhr } from "../../kern/uhr.svelte";
  import { zustandText } from "../../kern/wetterbild";
  import { meldekatalog } from "../../kern/gemeinsam";
  import { ansicht, oeffne, wischeSeite } from "../ansicht.svelte";
  import { grad, richtung } from "../format";
  import { warnZeitraum } from "../../kern/warnzeit";
  import { tempVar } from "../mikro/geometrie";
  import { hinweisUnter } from "../../kern/rechnen";
  import { standVon } from "../wetter.svelte";
  import { wischen } from "../wischen";
  import { lagebild, type Teil } from "../lage/lagebild";
  import Kopf from "../Kopf.svelte";
  import Symbol from "../Symbol.svelte";

  const stand = $derived(standVon(ansicht.ort));
  const d = $derived(stand.daten);
  const bild = $derived(d ? lagebild(d, uhr.jetzt) : null);
  const zone = $derived(d?.ort.zeitzone ?? "");
  const warnstatus = $derived(d?.bereiche.warnungen.status);
  const naechstes = $derived((d?.lage ?? []).find((e) => !e.laeuft && e.art !== "warnung"));
  const lageSymbol = $derived(
    naechstes?.quelle === "blitze" ? "fa-bolt" : (meldekatalog.arten.find((a) => a.schluessel === naechstes?.art)?.symbol ?? "fa-circle-info"),
  );
  const farbe = (t: Teil) => (t.temp === undefined ? undefined : `color: var(${tempVar(t.temp)})`);
</script>

{#snippet teile(liste: Teil[])}{#each liste as t}<span class:temp={t.temp !== undefined} style={farbe(t)}>{t.text}</span>{/each}{/snippet}

<div class="rollfeld" use:wischen={{ links: () => wischeSeite(1), rechts: () => wischeSeite(-1) }}>
  <Kopf />
  {#if d && bild}
    <main class="lage" aria-label="Lage">
      <p class="satz">{@render teile(bild.satz)}</p>
      <p class="folgesatz">{@render teile(bild.unter)}</p>

      {#if d.jetzt}
        <div class="jetzt">
          <Symbol code={d.jetzt.code} tag={d.jetzt.tag} klasse="jetzt-symbol" />
          <span class="jetzt-temp zahl" style="color: var({tempVar(d.jetzt.temp)})">{grad(d.jetzt.temp)}</span>
          <span class="jetzt-rest">{zustandText(d.jetzt.code)}, gefühlt {grad(d.jetzt.gefuehlt)}<br />Wind {Math.round(d.jetzt.wind)} km/h aus {richtung(d.jetzt.wind_grad)}</span>
        </div>
      {/if}

      {#if warnstatus === "fehlt" || d.warnungen?.length || naechstes}
        <h2>Gilt gerade</h2>
        {#if warnstatus === "fehlt"}
          <div class="zeile unbekannt" role="status">
            <span class="stufe-marke"><i class="fa-solid fa-question"></i></span>
            <span class="zeile-txt"><b>Warnlage unbekannt</b><span>Quelle antwortet nicht</span></span>
          </div>
        {/if}
        {#each d.warnungen ?? [] as w}
          <button class="zeile stufe-{Math.min(4, Math.max(1, w.stufe))}" onclick={() => oeffne({ art: "warnungen" })}>
            <span class="stufe-marke">{w.stufe}</span>
            <span class="zeile-txt"><b>{w.ereignis}</b><span>{warnZeitraum(w.von, w.bis, uhr.jetzt, zone)}</span></span>
            <i class="fa-solid fa-chevron-right pfeil"></i>
          </button>
        {/each}
        {#if naechstes}
          <button class="zeile ruhig" onclick={() => oeffne({ art: "lage" })}>
            <span class="stufe-marke"><i class="fa-solid {lageSymbol}"></i></span>
            <span class="zeile-txt"><b>{naechstes.titel}</b><span>{hinweisUnter(d, naechstes)}</span></span>
            <i class="fa-solid fa-chevron-right pfeil"></i>
          </button>
        {/if}
      {/if}

      <h2>Ausblick</h2>
      <ul class="ausblick">
        {#each bild.ausblick as a}
          <li>
            <span class="wann">{a.wann}</span>
            <Symbol code={a.code} tag={a.tag} klasse="ausblick-symbol" />
            <span class="was"><b>{@render teile(a.titel)}</b><span>{a.text}</span></span>
          </li>
        {/each}
      </ul>

      {#if bild.auffaellig.length}
        <h2>Fällt auf</h2>
        <div class="auffaellig">
          {#each bild.auffaellig as f (f.schluessel)}
            <div><span class="af-titel"><i class="fa-solid {f.symbol}"></i>{f.titel}</span><b>{f.wert}</b></div>
          {/each}
        </div>
      {/if}
    </main>
  {:else if stand.zustand === "fehlt"}
    <p class="leer">Keine Wetterdaten. Die Seite füllt sich, sobald der Dienst wieder antwortet.</p>
  {/if}
</div>

<style>
  .lage {
    padding: 0 calc(var(--rand) + 10px);
  }
  .satz {
    margin: 10px 0 6px;
    font-size: var(--s26);
    line-height: 1.18;
    font-weight: 600;
  }
  .folgesatz {
    margin: 0;
    color: var(--text-2);
  }
  .temp {
    white-space: nowrap;
  }
  .jetzt {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 16px 0 4px;
  }
  .jetzt :global(.jetzt-symbol) {
    width: calc(60px * var(--stufe));
    height: calc(60px * var(--stufe));
    flex: none;
  }
  .jetzt-temp {
    font-size: calc(52px * var(--stufe));
    font-weight: 500;
    line-height: 1;
    flex: none;
  }
  .jetzt-rest {
    min-width: 0;
    font-size: var(--s15);
    color: var(--text-2);
    line-height: 1.4;
  }
  h2 {
    margin: 20px 0 8px;
    font-size: var(--s13);
    font-weight: 600;
    color: var(--text-3);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .zeile {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px 8px 8px;
    margin-bottom: var(--fuge);
    border-radius: 8px;
    text-align: left;
    min-height: 54px;
  }
  .zeile .stufe-marke {
    width: 34px;
    height: 34px;
    border-radius: 7px;
    font-size: var(--s17);
  }
  .zeile.ruhig,
  .zeile.unbekannt {
    background: var(--flaeche);
  }
  .zeile.ruhig .stufe-marke,
  .zeile.unbekannt .stufe-marke {
    background: var(--flaeche-3);
    color: var(--text);
  }
  .zeile-txt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .zeile-txt b {
    font-weight: 700;
  }
  .zeile-txt span {
    font-size: var(--s15);
    color: var(--text-2);
  }
  .pfeil {
    color: var(--text-3);
    font-size: var(--s15);
  }
  .ausblick {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ausblick li {
    display: grid;
    grid-template-columns: calc(78px * var(--stufe)) calc(36px * var(--stufe)) minmax(0, 1fr);
    gap: 8px;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid var(--flaeche-2);
  }
  .wann {
    font-size: var(--s15);
    color: var(--text-2);
  }
  .ausblick :global(.ausblick-symbol) {
    width: calc(36px * var(--stufe));
    height: calc(36px * var(--stufe));
  }
  .was {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .was b {
    font-weight: 600;
  }
  .was > span {
    font-size: var(--s15);
    color: var(--text-2);
  }
  .auffaellig {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--fuge);
  }
  .auffaellig div {
    background: var(--flaeche);
    border-radius: 8px;
    padding: 8px 10px;
    min-width: 0;
  }
  .af-titel {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: var(--s13);
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .auffaellig b {
    display: block;
    margin-top: 2px;
    font-size: var(--s19);
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .leer {
    margin: 40px 24px;
    text-align: center;
    color: var(--text-2);
  }
</style>
