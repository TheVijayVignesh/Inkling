<script lang="ts">
  // "The Prop Room": the Magician's arena. A backstage storeroom: cupboards and steamer trunks, a rail of costumes, and one tally lamp hung unseen in the rafters.
  import { PROPS } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(PROPS[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="prop-room" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <path d="M0 0 H1200 V28 H0 Z" fill={c.beam} stroke={c.line} stroke-width="3" />
  {#each [140, 420, 700, 980] as x}<path d="M{x} 28 L{x + 60} 0" stroke={c.line} stroke-width="3" />{/each}
  <path d="M900 28 V60" stroke={c.line} stroke-width="2" /><circle cx="900" cy="72" r="12" fill={c.glow} stroke={c.line} stroke-width="2.5" /><path d="M897 66 l4 -3 v14" fill="none" stroke={c.line} stroke-width="2.2" />
  {#each [40, 250] as x}
    <rect x={x} y="50" width="150" height="170" fill={c.wood} stroke={c.line} stroke-width="3" />
    <path d="M{x + 75} 50 V220" stroke={c.line} stroke-width="2.5" /><circle cx={x + 66} cy="140" r="4" fill={c.brass} stroke={c.line} stroke-width="1.5" /><circle cx={x + 84} cy="140" r="4" fill={c.brass} stroke={c.line} stroke-width="1.5" />
  {/each}
  {#each [[760, 160], [830, 180], [1000, 150]] as [x, y]}
    <rect x={x} y={y} width="110" height={220 - y} fill={c.trunk} stroke={c.line} stroke-width="3" />
    <path d="M{x} {y + 14} H{x + 110}" stroke={c.line} stroke-width="2" /><rect x={x + 48} y={y + 8} width="14" height="14" fill={c.brass} stroke={c.line} stroke-width="1.5" />
  {/each}
  <path d="M470 70 H700" stroke={c.line} stroke-width="4" />
  {#each [490, 540, 590, 640] as x}<path d="M{x} 70 l-14 60 h28 Z M{x} 70 V74" fill={c.cloth} stroke={c.line} stroke-width="2" />{/each}
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" /><path d="M0 238 H1200" stroke={c.line} stroke-width="1.5" opacity="0.5" />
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
