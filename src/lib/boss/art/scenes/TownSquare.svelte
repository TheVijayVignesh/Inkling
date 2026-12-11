<script lang="ts">
  // "The Town Square at Dawn": the Early Herald's arena. Cobbles, a notice board, a lamppost and two houses that tell
  // two different stories: the first house's windows are lit with the news, the second's are still dark.
  import { SQUARE } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(SQUARE[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="town-square" data-mode={mode}>
  <rect width="1200" height="260" fill={c.sky} />
  <circle cx="600" cy="196" r="70" fill={c.lit} opacity="0.45" />
  {#each [{ x: 70, fill: c.house, lit: true }, { x: 850, fill: c.houseB, lit: false }] as { x, fill, lit }}
    <!-- A gabled house: lit windows in the first, dark ones in the second. -->
    <path d="M{x} 220 V96 L{x + 140} 30 L{x + 280} 96 V220 Z" fill={fill} stroke={c.line} stroke-width="5" stroke-linejoin="round" />
    <path d="M{x - 14} 102 L{x + 140} 22 L{x + 294} 102" fill="none" stroke={c.roof} stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
    {#each [[x + 40, 116], [x + 190, 116], [x + 40, 166], [x + 190, 166]] as [wx, wy]}
      <rect x={wx} y={wy} width="50" height="38" fill={lit ? c.lit : c.dark} stroke={c.line} stroke-width="3.5" />
      <path d="M{wx + 25} {wy} V{wy + 38} M{wx} {wy + 19} H{wx + 50}" stroke={c.line} stroke-width="2.5" />
    {/each}
    <rect x={x + 116} y="160" width="48" height="60" rx="4" fill={c.roof} stroke={c.line} stroke-width="3.5" />
  {/each}
  <!-- The notice board: one fresh sheet pinned on top of old ones. -->
  <path d="M470 220 V120 M570 220 V120" stroke={c.line} stroke-width="7" />
  <rect x="452" y="86" width="136" height="76" fill={c.board} stroke={c.line} stroke-width="4" />
  <path d="M446 86 L520 62 L594 86" fill={c.roof} stroke={c.line} stroke-width="4" stroke-linejoin="round" />
  {#each [[470, 98, -6], [510, 102, 4], [548, 96, -2]] as [x, y, r]}
    <rect x={x} y={y} width="30" height="42" transform="rotate({r} {x + 15} {y + 21})" fill={c.paper} stroke={c.line} stroke-width="2.5" />
  {/each}
  <!-- The lamppost. -->
  <path d="M720 220 V70" stroke={c.lamp} stroke-width="9" /><path d="M720 220 V70" stroke={c.line} stroke-width="2" />
  <path d="M700 70 h40 l-6 -26 h-28 Z" fill={c.lit} stroke={c.line} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M698 44 h44" stroke={c.line} stroke-width="5" stroke-linecap="round" />
  <!-- Cobbles. -->
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 24 }, (_, i) => i) as i}
    <ellipse cx={i * 52 + (i % 2) * 20} cy={232 + (i % 3) * 9} rx="18" ry="5" fill={c.cobble} stroke={c.line} stroke-width="1.6" />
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
