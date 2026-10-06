<script lang="ts">
  // "The Letterpress Shop": the Proofreader's arena. A cluttered print shop: slanted type cases, a flatbed press with a great wheel, proof sheets pegged on a line, and ink-stained boards.
  import { PRESS } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(PRESS[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="letterpress-shop" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <path d="M0 30 H1200" stroke={c.line} stroke-width="3" />
  {#each [60, 150, 240] as x}<path d="M{x} 30 l-6 10 M{x} 30 l6 10" stroke={c.line} stroke-width="2" /><rect x={x - 28} y="40" width="56" height="74" fill={c.paper} stroke={c.line} stroke-width="2.5" />{#each [0, 1, 2, 3, 4] as r}<path d="M{x - 22} {54 + r * 12} h{30 + ((r * 7) % 14)}" stroke={c.line} stroke-width="2" opacity="0.7" />{/each}<path d="M{x - 22} 100 h24" stroke={c.red} stroke-width="3" />{/each}
  {#each [440, 600] as x}<rect x={x} y="110" width="140" height="110" fill={c.wood} stroke={c.line} stroke-width="3" />{#each [0, 1, 2] as r}<rect x={x + 8} y={118 + r * 34} width="124" height="28" fill={c.case} stroke={c.line} stroke-width="1.8" />{#each [0, 1, 2, 3, 4, 5] as k}<rect x={x + 12 + k * 20} y={122 + r * 34} width="14" height="20" fill={c.type} stroke={c.line} stroke-width="1" />{/each}{/each}{/each}
  <rect x="800" y="110" width="260" height="110" fill={c.metal} stroke={c.line} stroke-width="4" />
  <circle cx="1100" cy="150" r="46" fill="none" stroke={c.line} stroke-width="8" /><circle cx="1100" cy="150" r="46" fill="none" stroke={c.metal} stroke-width="3" />
  {#each [0, 1, 2, 3, 4, 5] as i}<path d="M1100 150 L{1100 + Math.cos((i * Math.PI) / 3) * 46} {150 + Math.sin((i * Math.PI) / 3) * 46}" stroke={c.line} stroke-width="3" />{/each}
  <rect x="830" y="132" width="190" height="14" fill={c.line} /><rect x="860" y="96" width="60" height="16" fill={c.paper} stroke={c.line} stroke-width="2" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <circle cx="300" cy="240" r="14" fill={c.red} opacity="0.5" /><circle cx="340" cy="248" r="8" fill={c.red} opacity="0.5" />
</svg>

<style>
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
