<script lang="ts">
  // Regen gegen das Klimamittel derselben Tage: das Glas zeigt den aufgezeichneten Regen, die Linie das übliche Maß.
  import type { KachelProps } from "../kachelprops";
  import { regenvergleich } from "../../kern/klimavergleich";
  import { zeichneKlimaregen } from "../../zeichnung/klima";
  import Klimakachel from "./Klimakachel.svelte";

  let { kachel, daten }: KachelProps = $props();
</script>

<Klimakachel
  {kachel}
  ort={daten.ort.slug}
  titel="Regen"
  symbol="fa-glass-water"
  zeichne={(v, masse, modus) => {
    const werte = regenvergleich(v);
    return werte && zeichneKlimaregen(werte, ...masse, modus);
  }}
/>
