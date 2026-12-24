<script lang="ts">
  // Ein Messwert als Bild (Einstellung "groesse"), dieselben Werte wie am Telefon; unter dem Zeiger steht im
  // Windverlauf die Stunde.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { messwertbild } from "../../../kern/kachelwerte";
  import { zeichneMesswert } from "../../../zeichnung/messwerte";
  import { stelleBei } from "../../../zeichnung/verlauf";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const VORAUS_H = 24;

  const werte = $derived(messwertbild(daten.kompakt!, (conf.groesse as string) ?? "feuchte", VORAUS_H));
  const reihe = $derived(werte?.art === "wind" ? werte.reihe : null);
  let marke = $state<number | null>(null);
</script>

{#if werte}
  <Zeichenflaeche
    ab={[250, 122]}
    zeichne={(b, h, modus) => zeichneMesswert(werte, b, h, modus, marke)}
    beiStelle={reihe ? (anteil, b) => (marke = anteil === null ? null : stelleBei(anteil, b, reihe.length)) : undefined}
  />
{:else}
  <div class="kw-leer"><i class="fa-solid fa-gauge"></i><div>keine Angabe</div></div>
{/if}
