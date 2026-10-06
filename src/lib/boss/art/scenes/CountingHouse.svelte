<script lang="ts">
  // "The Counting House": the Abacus clerk's arena. A chalk-dusted room: a slate wall with rows of sums, a rack of giant abacuses, a high clerk's desk and a ledger.
  import { COUNTING } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(COUNTING[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="counting-house" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <rect x="60" y="24" width="360" height="150" fill={c.slate} stroke={c.line} stroke-width="5" />
  {#each [0, 1, 2, 3] as r}<path d="M80 {56 + r * 32} h{200 + ((r * 53) % 110)}" stroke={c.chalk} stroke-width="3" stroke-linecap="round" stroke-dasharray="14 8 3 8" />{/each}
  <path d="M340 44 v20 M330 54 h20" stroke={c.chalk} stroke-width="4" stroke-linecap="round" />
  {#each [520, 700] as x}
    <rect x={x} y="40" width="150" height="110" rx="6" fill="none" stroke={c.wood} stroke-width="8" /><rect x={x} y="40" width="150" height="110" rx="6" fill="none" stroke={c.line} stroke-width="2.5" />
    {#each [0, 1, 2, 3] as r}<path d="M{x + 4} {62 + r * 26} H{x + 146}" stroke={c.line} stroke-width="2.4" />{#each [0, 1, 2, 3, 4, 5] as b}<circle cx={x + 18 + b * 22 + (r % 2 ? 22 : 0)} cy={62 + r * 26} r="8" fill={c.bead} stroke={c.line} stroke-width="2" />{/each}{/each}
  {/each}
  <rect x="900" y="110" width="220" height="14" fill={c.wood} stroke={c.line} stroke-width="3" /><path d="M920 124 V220 M1100 124 V220" stroke={c.line} stroke-width="6" />
  <rect x="960" y="92" width="70" height="18" fill={c.paper} stroke={c.line} stroke-width="2.5" /><path d="M995 92 V110" stroke={c.line} stroke-width="2" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <path d="M120 238 q40 -8 90 0 M520 244 q50 -6 100 0 M900 236 q30 -6 60 0" fill="none" stroke={c.chalk} stroke-width="3" opacity="0.5" stroke-linecap="round" />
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
