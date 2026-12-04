<script lang="ts">
  // Gerüst aller Dialoge des Desktops: abgedunkelter Hintergrund, Tippen daneben oder Escape schließt.
  // Escape, das ein Eingabefeld im Dialog schon verarbeitet hat (preventDefault), schließt nicht.
  import type { Snippet } from "svelte";

  let { zu, klasse = "", titel, children }: { zu: () => void; klasse?: string; titel: string; children: Snippet } = $props();

  function taste(e: KeyboardEvent): void {
    if (e.key === "Escape" && !e.defaultPrevented) zu();
  }
</script>

<svelte:window onkeydown={taste} />
<div class="modal-hg" role="presentation" onclick={(e) => e.target === e.currentTarget && zu()}>
  <div class="modal {klasse}" role="dialog" aria-modal="true" aria-label={titel} tabindex="-1">
    {@render children()}
  </div>
</div>
