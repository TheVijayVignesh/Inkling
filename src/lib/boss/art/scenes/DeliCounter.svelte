<script lang="ts">
  // "The Deli Counter": the Double Ticket's arena. White wall tile, a now-serving board, a steel order rail with slips
  // pinned on it, hanging sausages and a long red counter; tickets litter the floor.
  import { DELI } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(DELI[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="deli-counter" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each Array.from({ length: 13 }, (_, i) => i) as r}<path d="M0 {r * 18} H1200" stroke={c.tile} stroke-width="2" />{/each}
  {#each Array.from({ length: 41 }, (_, i) => i) as k}<path d="M{k * 30} 0 V150" stroke={c.tile} stroke-width="2" />{/each}
  <!-- The now-serving board, with an empty glowing number window. -->
  <rect x="70" y="26" width="200" height="86" rx="10" fill={c.board} stroke={c.line} stroke-width="5" />
  <rect x="104" y="44" width="132" height="50" rx="6" fill={c.glow} stroke={c.line} stroke-width="3" />
  {#each [128, 152, 176, 200] as x}<rect x={x} y="52" width="16" height="34" rx="3" fill="none" stroke={c.board} stroke-width="3" opacity="0.35" />{/each}
  <!-- The order rail: slips clipped along a steel bar, one hanging crooked. -->
  <path d="M360 52 H860" stroke={c.line} stroke-width="9" stroke-linecap="round" />
  <path d="M360 52 H860" stroke={c.steel} stroke-width="5" stroke-linecap="round" />
  {#each [0, 1, 2, 3, 4, 5, 6] as i}
    {@const x = 390 + i * 68}
    <g transform="rotate({i === 4 ? 14 : (i % 2) * 3 - 1.5} {x} 52)">
      <rect x={x - 22} y="54" width="44" height="58" fill={c.paper} stroke={c.line} stroke-width="2.6" />
      <path d="M{x - 14} 68 h26 M{x - 14} 80 h20 M{x - 14} 92 h24" stroke={c.line} stroke-width="2" opacity="0.55" />
      <circle cx={x} cy="56" r="4" fill={c.brass} stroke={c.line} stroke-width="2" />
    </g>
  {/each}
  <!-- Hanging sausages on a hook bar. -->
  <path d="M920 30 H1150" stroke={c.line} stroke-width="5" stroke-linecap="round" />
  {#each [0, 1, 2, 3, 4] as i}
    {@const x = 940 + i * 48}
    <path d="M{x} 30 v10" stroke={c.line} stroke-width="3" />
    <path d="M{x - 9} 44 q9 -8 18 0 v{36 + (i % 3) * 10} q-9 10 -18 0 Z" fill={i % 2 ? c.counterB : c.counter} stroke={c.line} stroke-width="3" />
  {/each}
  <!-- The counter: a long red front with a steel top and a glass case on the right. -->
  <rect x="0" y="150" width="1200" height="14" fill={c.steel} stroke={c.line} stroke-width="3" />
  <rect x="0" y="164" width="1200" height="56" fill={c.counter} stroke={c.line} stroke-width="3" />
  {#each Array.from({ length: 12 }, (_, i) => i) as i}<path d="M{i * 100 + 50} 170 V214" stroke={c.counterB} stroke-width="6" stroke-linecap="round" />{/each}
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each [[140, 238, -20], [420, 246, 15], [690, 236, 40], [980, 244, -10]] as [x, y, r]}
    <rect x={x - 12} y={y - 6} width="24" height="12" transform="rotate({r} {x} {y})" fill={c.paper} stroke={c.line} stroke-width="2" />
  {/each}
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
