<script lang="ts">
  // Amtliche Warnungen, höchste Stufe zuerst. Formen 1x1, 2x1, 3x1, 3x2. Fällt die Quelle aus, zeigt das die
  // Hülle ("Warnlage unbekannt"). Tippen öffnet alle Warnungen (Hülle).
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { warnwerte } from "../../kern/szene";
  import { uhr } from "../../kern/uhr.svelte";
  import { zeichneWarnungen } from "../../zeichnung/warnung";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const groesse = $derived(masse(kachel));
  const lage = $derived(warnwerte(daten, new Date(uhr.bildzeit)));
</script>

<Zeichnung fuellend svg={zeichneWarnungen(lage.liste, lage.hinweis, ...groesse, modus())} />
