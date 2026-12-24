<script lang="ts">
  // Mond, wie er heute aussieht, mit Beleuchtung und dem nächsten Voll- und Neumond.
  import Zeichenflaeche from "../../Zeichenflaeche.svelte";
  import { mondwerte } from "../../../kern/kachelwerte";
  import { zeitzoneFuer } from "../../../kern/orte.svelte";
  import { uhr } from "../../../kern/uhr.svelte";
  import { zeichneMond } from "../../../zeichnung/gestirne";

  let { ort }: { ort: string } = $props();

  // Gezählt wird in Kalendertagen des Orts; ohne bekannte Zeitzone gilt die des Geräts.
  const zone = $derived(zeitzoneFuer(ort) || Intl.DateTimeFormat().resolvedOptions().timeZone);
  const werte = $derived(mondwerte(uhr.jetzt, zone));
</script>

<Zeichenflaeche ab={[250, 122]} zeichne={(b, h, modus) => zeichneMond(werte, b, h, modus)} />
