<script lang="ts">
  // Zeigt eine Zeichnung aus src/zeichnung und hält ihre Bewegung an, solange sie nicht zu sehen ist.
  // Der SVG-Text entsteht ausschließlich im eigenen Code aus Zahlen und festen Worten.
  let { svg, fuellend = false }: { svg: string; fuellend?: boolean } = $props();

  let ruht = $state(true);

  function beobachte(knoten: HTMLElement) {
    const waechter = new IntersectionObserver(([e]) => (ruht = !e.isIntersecting), { rootMargin: "80px" });
    waechter.observe(knoten);
    return { destroy: () => waechter.disconnect() };
  }
</script>

<div class="huelle" class:fuellend class:ruht use:beobachte>{@html svg}</div>

<style>
  .huelle {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }
  /* Bis an den Rand der Kachel */
  .fuellend {
    position: absolute;
    inset: 0;
  }
  .huelle :global(.zeichnung) {
    display: block;
    width: 100%;
    height: 100%;
    font-family: "Barlow", system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  /* Rand in Flächenfarbe um Schrift, die auf bewegtem Grund steht */
  .huelle :global(.z-hof) {
    paint-order: stroke;
    stroke: var(--flaeche-3);
    stroke-width: 6px;
    stroke-linejoin: round;
  }

  .huelle :global(.z-stroem) { animation: z-stroem var(--dauer) linear infinite; }
  .huelle :global(.z-zieh) { animation: z-zieh var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-wiegen) { animation: z-wiegen var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-halme) { animation: z-halme var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-blaetter > *) { animation: z-blatt var(--dauer) linear infinite; animation-delay: calc(var(--versatz) * -2.6s); }
  .ruht :global(*) { animation-play-state: paused !important; }
  @media (prefers-reduced-motion: reduce) {
    .huelle :global(*) { animation: none !important; }
  }

  @keyframes -global-z-stroem { to { transform: translateX(var(--weg)); } }
  @keyframes -global-z-zieh { from { transform: translateX(calc(var(--weg) * -1)); } to { transform: translateX(var(--weg)); } }
  @keyframes -global-z-wiegen { from { transform: rotate(calc(var(--ausschlag) * -1)); } to { transform: rotate(var(--ausschlag)); } }
  @keyframes -global-z-halme { from { transform: skewX(0); } to { transform: skewX(-7deg); } }
  @keyframes -global-z-blatt {
    from { transform: translate(-14px, 0); opacity: 0; }
    20% { opacity: 1; }
    to { transform: translate(60px, 12px); opacity: 0; }
  }
</style>
