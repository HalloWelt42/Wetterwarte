<script lang="ts">
  // Amtliche Warnungen untereinander, die höchste zuerst.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { warnwerte } from "../../../kern/szene";
  import { uhr } from "../../../kern/uhr.svelte";
  import { zeichneWarnungen } from "../../../zeichnung/warnung";

  // Daten kommen von der Kachelhülle (KachelKoerper), erst wenn sie geladen sind.
  let { daten }: { daten: OrtDaten } = $props();

  const lage = $derived(warnwerte(daten.kompakt!, new Date(uhr.bildzeit)));
</script>

<Zeichenflaeche ab={[320, 180]} zeichne={(b, h, modus) => zeichneWarnungen(lage.liste, lage.hinweis, b, h, modus)} />
