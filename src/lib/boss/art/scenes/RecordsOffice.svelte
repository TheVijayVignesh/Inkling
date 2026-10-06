<script lang="ts">
  // "The Records Office": the Archivist's arena. A cramped slate-blue office: a wall of pigeonholes, a rack of rubber stamps, a filing cabinet and a pot of red ink; a worn wooden floor.
  import { RECORDS } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(RECORDS[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="records-office" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [60, 330, 760, 1010] as px}
    <rect x={px} y="30" width="170" height="130" fill={c.wood} stroke={c.line} stroke-width="3" />
    {#each [0, 1, 2, 3] as col}{#each [0, 1, 2] as row}
      <rect x={px + 8 + col * 40} y={38 + row * 40} width="34" height="34" fill={c.hole} stroke={c.line} stroke-width="1.5" />
      {#if (col * 2 + row) % 3 !== 1}<rect x={px + 12 + col * 40} y={46 + row * 40} width="26" height="20" fill={c.paper} stroke={c.line} stroke-width="1" />{/if}
    {/each}{/each}
  {/each}
  <!-- Rubber stamp rack -->
  <rect x="540" y="100" width="130" height="8" fill={c.wood} stroke={c.line} stroke-width="2" />
  {#each [556, 586, 616, 646] as x}<rect x={x - 4} y="76" width="8" height="24" fill={c.wood} stroke={c.line} stroke-width="2" /><rect x={x - 10} y="96" width="20" height="6" fill={c.ink} stroke={c.line} stroke-width="1.5" />{/each}
  <!-- Filing cabinet and an ink pot -->
  <rect x="420" y="110" width="80" height="110" fill={c.metal} stroke={c.line} stroke-width="3" />
  {#each [0, 1, 2] as i}<rect x="428" y={118 + i * 34} width="64" height="28" fill="none" stroke={c.line} stroke-width="2" /><rect x="452" y={128 + i * 34} width="16" height="5" fill={c.line} />{/each}
  <rect x="700" y="196" width="26" height="24" rx="4" fill={c.ink} stroke={c.line} stroke-width="2.5" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as i}<path d="M{i * 130 + 40} 220 V260" stroke={c.line} stroke-width="1.5" opacity="0.5" />{/each}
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
