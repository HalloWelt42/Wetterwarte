<script lang="ts">
  // Monatsvergleich: eigene Aufzeichnung gegen das Klimamittel derselben Tage. 1x1 die Abweichung, 2x1 und 3x1 mit den
  // Monaten davor, 3x2 der Verlauf Tag für Tag.
  import type { KachelProps } from "../kachelprops";
  import { klimawerte } from "../../kern/klimavergleich";
  import { zeichneKlima } from "../../zeichnung/klima";
  import Klimakachel from "./Klimakachel.svelte";

  let { kachel, daten }: KachelProps = $props();
</script>

<Klimakachel
  {kachel}
  ort={daten.ort.slug}
  titel="Klima"
  symbol="fa-chart-column"
  zeichne={(v, masse, modus) => {
    const werte = klimawerte(v);
    return werte && zeichneKlima(werte, ...masse, modus);
  }}
/>
