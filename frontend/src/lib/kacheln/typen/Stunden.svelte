<script lang="ts">
  // Stunden als Verlauf; unter dem Zeiger steht die Stunde mit Temperatur, Zustand und Regen.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { stundenwerte } from "../../../kern/szene";
  import { stundeBei, zeichneStunden } from "../../../zeichnung/stunden";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const reihe = $derived(stundenwerte(daten.kompakt!, ((conf.anzahl as number) ?? 18) + 1));
  let marke = $state(0);
</script>

<Zeichenflaeche
  ab={[560, 210]}
  zeichne={(b, h, modus) => zeichneStunden(reihe, b, h, modus, marke)}
  beiStelle={(anteil, b) => (marke = anteil === null ? 0 : stundeBei(anteil, b, reihe.length))}
/>
