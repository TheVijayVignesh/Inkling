<script lang="ts">
  // Full-set aura: a flame-shaped glow around Shadow, rising in tongues like a fighting-anime power aura. Always on
  // when a whole set is worn; `flare` makes it taller, brighter and faster (attacks). Two flame layers with different
  // tongues flicker against each other. Reduced motion: one still frame. Drawn behind Shadow.
  let { color, box, flare = false, uid }: { color: string; box: { x0: number; y0: number; x1: number; y1: number }; flare?: boolean; uid: string } = $props();

  /** Flame envelope around the box: an ellipse whose upper half breaks into rising tongues. */
  function flame(phase: number, amp: number): string {
    const cx = (box.x0 + box.x1) / 2;
    const cy = (box.y0 + box.y1) / 2 + 4;
    const rx = (box.x1 - box.x0) / 2 + 5;
    const ry = (box.y1 - box.y0) / 2 + 5;
    const pts: string[] = [];
    const N = 96;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const top = Math.max(0, -Math.sin(a)); // 1 at the top, 0 on the lower half
      const tongue = Math.pow(Math.max(0, Math.cos(7 * a + phase)), 6) * (0.15 + top);
      const r = 1 + amp * tongue * 0.3;
      const lift = amp * tongue * ry * 0.18; // flames lean upward
      pts.push(`${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r - lift).toFixed(1)}`);
    }
    return `M${pts.join(' L')} Z`;
  }
  const amp = $derived(flare ? 1.7 : 1);
  const a = $derived(flame(0, amp));
  const b = $derived(flame(1.9, amp * 0.9));
  const core = $derived(flame(3.3, amp * 0.5));
</script>

<defs>
  <clipPath id="{uid}-aura-clip"><rect x="-12" y="-4" width="184" height="182" /></clipPath>
  <filter id="{uid}-aura-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.1" /></filter>
  <radialGradient id="{uid}-aura-fill" cx="0.5" cy="0.6" r="0.6">
    <stop offset="0" stop-color={color} stop-opacity="0" />
    <stop offset="0.75" stop-color={color} stop-opacity="0.16" />
    <stop offset="1" stop-color={color} stop-opacity="0.5" />
  </radialGradient>
</defs>
<g clip-path="url(#{uid}-aura-clip)">
<g class="aura" class:flare filter="url(#{uid}-aura-blur)" data-aura={color}>
  <path class="la" d={a} fill="url(#{uid}-aura-fill)" stroke={color} stroke-width="1.6" stroke-opacity="0.9" />
  <path class="lb" d={b} fill="url(#{uid}-aura-fill)" stroke={color} stroke-width="1.6" stroke-opacity="0.9" />
  <path d={core} fill="none" stroke="#ffffff" stroke-width="0.8" opacity={flare ? 0.5 : 0.25} />
</g>
</g>

<style>
  .aura {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: pulse 0.9s ease-in-out infinite alternate;
  }
  .aura.flare {
    animation-duration: 0.35s;
  }
  .la {
    animation: flick 0.5s steps(1) infinite;
  }
  .lb {
    animation: flick 0.5s steps(1) infinite reverse;
  }
  .aura.flare .la,
  .aura.flare .lb {
    animation-duration: 0.2s;
  }
  @keyframes pulse {
    to {
      transform: scale(1.04, 1.08);
    }
  }
  @keyframes flick {
    0% {
      opacity: 1;
    }
    50% {
      opacity: 0.25;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .aura,
    .la,
    .lb {
      animation: none;
    }
  }
</style>
