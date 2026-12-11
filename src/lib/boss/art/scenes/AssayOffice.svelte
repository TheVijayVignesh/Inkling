<script lang="ts">
  // "The Assay Office": the Crooked Scale's arena. Oxblood wainscot, a tall graduated dial on the wall whose needle sits
  // just off true, a glass-fronted weights cabinet and a counter of bead trays.
  import { ASSAY } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(ASSAY[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="assay-office" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <rect x="0" y="138" width="1200" height="82" fill={c.panel} stroke={c.line} stroke-width="3" />
  {#each Array.from({ length: 10 }, (_, i) => i) as i}<rect x={i * 124 + 14} y="148" width="96" height="62" rx="4" fill={c.panelB} stroke={c.line} stroke-width="2.5" />{/each}
  <!-- The great dial: a half-round gauge with its needle a hair past the centre mark. -->
  <path d="M120 128 A110 110 0 0 1 340 128 Z" fill={c.dial} stroke={c.line} stroke-width="5" />
  {#each Array.from({ length: 13 }, (_, i) => i) as k}
    {@const a = ((k - 6) * 13 * Math.PI) / 180}
    <path d="M{230 + 96 * Math.sin(a)} {128 - 96 * Math.cos(a)} L{230 + (k % 3 === 0 ? 78 : 86) * Math.sin(a)} {128 - (k % 3 === 0 ? 78 : 86) * Math.cos(a)}" stroke={c.line} stroke-width={k === 6 ? 4 : 2.4} />
  {/each}
  <path d="M230 128 L250 46" stroke={c.panel} stroke-width="5" stroke-linecap="round" />
  <circle cx="230" cy="128" r="9" fill={c.brass} stroke={c.line} stroke-width="3" />
  <!-- The weights cabinet: stepped brass weights behind glass. -->
  <rect x="480" y="24" width="250" height="114" fill={c.wood} stroke={c.line} stroke-width="5" />
  <rect x="494" y="36" width="222" height="90" fill={c.wall} stroke={c.line} stroke-width="3" opacity="0.85" />
  {#each [0, 1, 2, 3, 4, 5] as i}
    {@const h = 16 + i * 8}
    <path d="M{506 + i * 34} 126 V{126 - h} q14 -10 28 0 V126 Z" fill={c.brass} stroke={c.line} stroke-width="2.5" />
    <circle cx={520 + i * 34} cy={126 - h - 6} r="4" fill={c.brass} stroke={c.line} stroke-width="2" />
  {/each}
  <path d="M605 36 V126" stroke={c.line} stroke-width="3" />
  <!-- The counter with bead trays. -->
  <rect x="820" y="112" width="340" height="18" fill={c.wood} stroke={c.line} stroke-width="3.5" />
  {#each [0, 1, 2] as t}
    <rect x={836 + t * 108} y="98" width="92" height="14" rx="3" fill={c.dial} stroke={c.line} stroke-width="2.5" />
    {#each [0, 1, 2, 3, 4] as b}<circle cx={848 + t * 108 + b * 17} cy="98" r="6" fill={c.bead} stroke={c.line} stroke-width="1.8" />{/each}
  {/each}
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 20 }, (_, i) => i) as i}<path d="M{i * 64} 220 V260" stroke={c.line} stroke-width="1.5" opacity="0.3" />{/each}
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
