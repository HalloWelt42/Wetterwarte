<script lang="ts">
  // Luftdruck mit Tendenz und Verlauf.
  import type { OrtDaten } from "../../ortdaten.svelte";
  import Messwert from "./Messwert.svelte";

  let { daten }: { daten: OrtDaten } = $props();
</script>

<Messwert conf={{ groesse: "druck" }} {daten} />
