<script lang="ts">
  // Tage: 1x1 morgen, 1x3 schmal als Zeilen, sonst Säulen von Tief bis Hoch. Formen 1x1, 1x3, 2x2, 3x2, 3x3.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { tagwerte } from "../../kern/szene";
  import { zeichneTage } from "../../zeichnung/tage";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const modus = zeichenmodus();
  const groesse = $derived(masse(kachel));
</script>

<Zeichnung fuellend svg={zeichneTage(tagwerte(daten), ...groesse, modus())} />
