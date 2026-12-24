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

  /* Dasselbe auf der Kachelfläche */
  .huelle :global(.z-rand) {
    paint-order: stroke;
    stroke: var(--flaeche);
    stroke-width: 5px;
    stroke-linejoin: round;
  }
  .huelle :global(.z-zeichen) {
    font-family: "Font Awesome 7 Free";
    font-weight: 900;
  }

  .huelle :global(.z-stroem) { animation: z-stroem var(--dauer) linear infinite; }
  .huelle :global(.z-zieh) { animation: z-zieh var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-wiegen) { animation: z-wiegen var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-halme) { animation: z-halme var(--dauer) ease-in-out infinite alternate; }
  .huelle :global(.z-blaetter > *) { animation: z-blatt var(--dauer) linear infinite; animation-delay: calc(var(--versatz) * -2.6s); }
  .huelle :global(.z-fall) { animation: z-fall var(--dauer) linear infinite; }
  .huelle :global(.z-strahlen) { animation: z-strahlen 40s linear infinite; }
  .huelle :global(.z-schnell) { animation-duration: 5s; }
  .huelle :global(.z-schwirr) { animation: z-schwirr 7s ease-in-out infinite; }
  .huelle :global(.z-anders) { animation-duration: 5s; animation-direction: reverse; }
  .huelle :global(.z-tropf > *) { animation: z-tropf 1.5s ease-in infinite; animation-delay: calc(var(--versatz) * -1); }
  .huelle :global(.z-langsam > *) { animation-duration: 3.2s; }
  .huelle :global(.z-blitz) { animation: z-blitz 5s linear infinite; }
  .ruht :global(*) { animation-play-state: paused !important; }
  @media (prefers-reduced-motion: reduce) {
    .huelle :global(*) { animation: none !important; }
  }

  @keyframes -global-z-stroem { to { transform: translateX(var(--weg)); } }
  @keyframes -global-z-fall { from { transform: translate(var(--fx), var(--fy)); } to { transform: translate(0, 0); } }
  @keyframes -global-z-schwirr { 0%, 100% { transform: translate(-3px, 2px); } 50% { transform: translate(3px, -3px); } }
  @keyframes -global-z-strahlen { to { transform: rotate(360deg); } }
  @keyframes -global-z-tropf {
    from { transform: translateY(-3px); opacity: 0; }
    35%, 75% { opacity: 1; }
    to { transform: translateY(4px); opacity: 0; }
  }
  @keyframes -global-z-blitz { 0%, 84%, 90%, 96%, 100% { opacity: 1; } 87%, 93% { opacity: 0.25; } }
  @keyframes -global-z-zieh { from { transform: translateX(calc(var(--weg) * -1)); } to { transform: translateX(var(--weg)); } }
  @keyframes -global-z-wiegen { from { transform: rotate(calc(var(--ausschlag) * -1)); } to { transform: rotate(var(--ausschlag)); } }
  @keyframes -global-z-halme { from { transform: skewX(0); } to { transform: skewX(-7deg); } }
  @keyframes -global-z-blatt {
    from { transform: translate(-14px, 0); opacity: 0; }
    20% { opacity: 1; }
    to { transform: translate(60px, 12px); opacity: 0; }
  }
</style>
