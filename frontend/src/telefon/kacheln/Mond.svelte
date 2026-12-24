<script lang="ts">
  // Mond: 1x1 Scheibe und Phase, 2x1 dazu beleuchteter Anteil und die Tage bis Voll- und Neumond. Gerechnet im Gerät.
  import type { KachelProps } from "../kachelprops";
  import { masse } from "../kachelprops";
  import { mondwerte } from "../../kern/kachelwerte";
  import { uhr } from "../../kern/uhr.svelte";
  import { zeichneMond } from "../../zeichnung/gestirne";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, zone }: KachelProps = $props();

  const STUNDE_MS = 3_600_000;
  const modus = zeichenmodus();
  const stunde = $derived(Math.floor(uhr.jetzt.getTime() / STUNDE_MS));
  const werte = $derived(mondwerte(new Date(stunde * STUNDE_MS), zone));
</script>

<Zeichnung fuellend svg={zeichneMond(werte, ...masse(kachel), modus())} />
