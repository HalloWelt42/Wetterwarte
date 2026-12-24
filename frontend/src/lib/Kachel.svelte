<script lang="ts">
  import { registry, untertitel } from "./kacheln/registry";
  import KachelKoerper from "./kacheln/KachelKoerper.svelte";
  import { ui } from "./ui.svelte";
  import { wetter } from "./wetter.svelte";
  import { orteState } from "../kern/orte.svelte";
  import { konf } from "./kachelConf.svelte";
  import HilfeLink from "./HilfeLink.svelte";

  let {
    typ,
    id,
    conf = {},
    onEntfernen,
  }: { typ: string; id: string; conf?: Record<string, unknown>; onEntfernen: () => void } = $props();

  const def = $derived(registry[typ]);
  const eigenerTitel = $derived((conf.titel as string) || "");
  const titel = $derived(eigenerTitel || def?.titel);
  // Ort je Kachel: eigener Ort aus den Einstellungen, sonst der aktive Ort.
  const ort = $derived((conf.ort as string) || wetter.slug);
  const ortName = $derived(orteState.liste.find((o) => o.slug === ort)?.name ?? wetter.ort);
  const unter = $derived(untertitel(def, conf, ortName));
  const hilfeThema = $derived(def?.hilfe ?? "kacheln");

  function oeffneEinstellungen(): void {
    konf.id = id;
    konf.typ = typ;
    konf.werte = { ...conf };
    ui.einstellungen = true;
  }
</script>

<div class="kachel-w">
  <div class="kw-kopf">
    <i class="fa-solid fa-grip-vertical kw-griffpunkte"></i>
    <span class="kw-titel" title={unter && !eigenerTitel ? `${titel}, ${unter}` : titel}><span class="kw-name">{#if def?.kurz && !eigenerTitel}<span class="lang">{titel}</span><span class="kurz">{def.kurz}</span>{:else}{titel}{/if}</span>{#if unter && !eigenerTitel}<span class="ort">{unter}</span>{/if}</span>
    <span class="kw-werkz">
      <HilfeLink topic={hilfeThema} />
      <button class="icon-knopf" title="Einstellungen" aria-label="Einstellungen" onclick={oeffneEinstellungen}><i class="fa-solid fa-sliders"></i></button>
      <button class="icon-knopf gefahr" title="Kachel entfernen" aria-label="Kachel entfernen" onclick={onEntfernen}><i class="fa-solid fa-xmark"></i></button>
    </span>
  </div>
  <div class="kw-koerper"><KachelKoerper {typ} {id} {conf} {ort} /></div>
</div>
