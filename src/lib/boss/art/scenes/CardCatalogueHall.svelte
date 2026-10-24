<script lang="ts">
  // "The Card-Catalogue Hall": the Card Archivist's arena. Walls of tiny drawers with brass pulls and label cards, a rolling ladder and a hanging lamp.
  import { CARDS } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(CARDS[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="card-catalogue-hall" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [0, 1] as blk}
    <rect x={blk ? 780 : 40} y="30" width="380" height="190" fill={c.oak} stroke={c.line} stroke-width="5" />
    {#each [0, 1, 2, 3, 4] as r}{#each [0, 1, 2, 3, 4] as k}
      <rect x={(blk ? 788 : 48) + k * 74} y={36 + r * 36} width="66" height="30" fill={(r + k) % 2 ? c.oak : c.oakB} stroke={c.line} stroke-width="2.4" />
      <rect x={(blk ? 788 : 48) + k * 74 + 21} y={42 + r * 36} width="24" height="10" fill={c.card} stroke={c.line} stroke-width="1.6" />
      <path d="M{(blk ? 788 : 48) + k * 74 + 26} {58 + r * 36} h14" stroke={c.brass} stroke-width="3.5" stroke-linecap="round" />
    {/each}{/each}
  {/each}
  <path d="M600 0 V50" stroke={c.line} stroke-width="3" /><path d="M570 76 L586 50 H614 L630 76 Z" fill={c.lamp} stroke={c.line} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M450 224 L500 40 M520 224 L560 48" stroke={c.ladder} stroke-width="8" stroke-linecap="round" /><path d="M452 200 H508 M458 168 H518 M466 134 H526 M474 100 H536" stroke={c.ladder} stroke-width="5" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <path d="M140 242 q50 -8 100 0 M900 238 q40 -6 80 0" fill="none" stroke={c.line} stroke-width="3" opacity="0.3" stroke-linecap="round" />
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
