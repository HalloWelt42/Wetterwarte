<script lang="ts">
  // Eigene Aufzeichnung gegen das Klimamittel (Einstellung "groesse": Temperatur oder Regen); im Tagesverlauf steht
  // unter dem Zeiger der einzelne Tag.
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { nutzeKlimavergleich } from "../../../kern/klimadaten.svelte";
  import { klimawerte, regenvergleich } from "../../../kern/klimavergleich";
  import { tagBei, zeichneKlima, zeichneKlimaregen } from "../../../zeichnung/klima";

  let { conf = {}, ort }: { conf?: Record<string, any>; ort: string } = $props();

  const klima = nutzeKlimavergleich(() => ort);
  const temperatur = $derived(klima.daten && conf.groesse !== "regen" ? klimawerte(klima.daten) : null);
  const regen = $derived(klima.daten && conf.groesse === "regen" ? regenvergleich(klima.daten) : null);

  let marke = $state<number | null>(null);
  // Der Zeiger meldet nur seine Lage in der Breite; ob Tage gezeichnet sind, hängt auch an der Höhe.
  let hoehe = 0;
</script>

{#if klima.zustand === "laedt"}
  <div class="kw-laden" aria-busy="true" aria-label="Lädt"><span class="sk" style="width: 55%"></span><span class="sk" style="width: 80%"></span></div>
{:else if klima.zustand === "fehlt"}
  <div class="kw-leer"><i class="fa-solid fa-plug-circle-xmark"></i><div>Klimadaten gerade nicht erreichbar.</div></div>
{:else if temperatur}
  <Zeichenflaeche
    ab={[340, 200]}
    zeichne={(b, h, modus) => {
      hoehe = h;
      return zeichneKlima(temperatur, b, h, modus, marke);
    }}
    beiStelle={(anteil, b) => (marke = anteil === null ? null : tagBei(anteil, b, hoehe, temperatur.tage.length))}
  />
{:else if regen}
  <Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneKlimaregen(regen, b, h, modus)} />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-hourglass-half"></i><div>Der Vergleich beginnt nach dem ersten vollen Tag der Aufzeichnung.</div></div>
{/if}
