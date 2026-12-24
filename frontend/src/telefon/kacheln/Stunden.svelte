<script lang="ts">
  // Stunden: 2x1 und 3x1 als Spalten, 3x2 zwölf und 3x3 vierundzwanzig Stunden als Verlauf.
  import type { KachelProps } from "../kachelprops";
  import { form, masse } from "../kachelprops";
  import { stundenwerte } from "../../kern/szene";
  import { zeichneStunden } from "../../zeichnung/stunden";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const ANZAHL: Record<string, number> = { "2x1": 4, "3x1": 6, "3x2": 13, "3x3": 25 };
  const modus = zeichenmodus();
  const groesse = $derived(masse(kachel));
  const reihe = $derived(stundenwerte(daten, ANZAHL[form(kachel)] ?? 13));
</script>

<Zeichnung fuellend svg={zeichneStunden(reihe, ...groesse, modus())} />
