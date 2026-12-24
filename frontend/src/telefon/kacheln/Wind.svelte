<script lang="ts">
  // Wind als Kompass, Windsack oder Baum (Einstellung "ansicht"), je in 1x1, 2x1 und 2x2. Die Zeichnung füllt die Kachel.
  import type { KachelProps } from "../kachelprops";
  import { form } from "../kachelprops";
  import { einstellung } from "../../kern/gemeinsam";
  import type { Form } from "../../zeichnung/svg";
  import { zeichneWind, type Windansicht } from "../../zeichnung/wind";
  import Zeichnung from "../../zeichnung/Zeichnung.svelte";
  import KKopf from "../KKopf.svelte";
  import { zeichenmodus } from "../zeichenmodus";

  let { kachel, daten }: KachelProps = $props();

  const FORMEN: Record<string, Form> = { "1x1": "S", "2x1": "M", "2x2": "L" };
  const modus = zeichenmodus();
  const j = $derived(daten.jetzt);
  const ansicht = $derived(einstellung<Windansicht>("wind", kachel.conf, "ansicht"));
</script>

{#if !j}
  <KKopf titel="Wind" symbol="fa-wind" />
  <div class="k-mitte"><div class="k-hinweis">keine Angabe</div></div>
{:else}
  <Zeichnung fuellend svg={zeichneWind(ansicht, { wind: j.wind, boeen: j.boeen, grad: j.wind_grad }, FORMEN[form(kachel)] ?? "S", modus())} />
{/if}
