<script lang="ts">
  // Tage als Säulen von Tief bis Hoch, darunter der Regen.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { tagwerte } from "../../../kern/szene";
  import { zeichneTage } from "../../../zeichnung/tage";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { conf = {}, daten }: { conf?: Record<string, any>; daten: OrtDaten } = $props();

  const tage = $derived(tagwerte(daten.kompakt!, (conf.anzahl as number) ?? 7));
</script>

<Zeichenflaeche ab={[300, 270]} zeichne={(b, h, modus) => zeichneTage(tage, b, h, modus)} />
