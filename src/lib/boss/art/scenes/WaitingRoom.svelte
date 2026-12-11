<script lang="ts">
  // "The Waiting Room": the Stalled Hourglass's arena. Striped sage wallpaper, a big wall clock, a shuttered counter
  // window, a potted palm and a long row of wooden chairs that nobody is ever called from.
  import { WAITING } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(WAITING[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="waiting-room" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each Array.from({ length: 30 }, (_, i) => i) as i}<rect x={i * 40} y="0" width="18" height="220" fill={c.stripe} />{/each}
  <path d="M0 132 H1200" stroke={c.wood} stroke-width="8" /><path d="M0 132 H1200" stroke={c.line} stroke-width="2" />
  <!-- The wall clock: its hands stuck at "just a moment". -->
  <circle cx="190" cy="66" r="46" fill={c.clock} stroke={c.line} stroke-width="5" />
  <circle cx="190" cy="66" r="52" fill="none" stroke={c.brass} stroke-width="4" />
  {#each Array.from({ length: 12 }, (_, i) => i) as k}
    <path d="M{190 + 36 * Math.sin((k * Math.PI) / 6)} {66 - 36 * Math.cos((k * Math.PI) / 6)} L{190 + 42 * Math.sin((k * Math.PI) / 6)} {66 - 42 * Math.cos((k * Math.PI) / 6)}" stroke={c.line} stroke-width="3" />
  {/each}
  <path d="M190 66 L190 34 M190 66 L212 72" stroke={c.line} stroke-width="4" stroke-linecap="round" />
  <!-- The counter window, shutter pulled down. -->
  <rect x="470" y="22" width="260" height="104" fill={c.wood} stroke={c.line} stroke-width="5" />
  <rect x="486" y="36" width="228" height="80" fill={c.shutter} stroke={c.line} stroke-width="3" />
  {#each Array.from({ length: 7 }, (_, i) => i) as i}<path d="M486 {46 + i * 11} H714" stroke={c.line} stroke-width="2" opacity="0.5" />{/each}
  <rect x="580" y="108" width="40" height="8" rx="3" fill={c.brass} stroke={c.line} stroke-width="2" />
  <rect x="440" y="126" width="320" height="12" fill={c.wood} stroke={c.line} stroke-width="3" />
  <!-- A bell on the counter, and a potted palm. -->
  <path d="M700 118 q12 -18 24 0 Z" fill={c.brass} stroke={c.line} stroke-width="2.5" /><path d="M698 118 h28" stroke={c.line} stroke-width="3" />
  <path d="M1060 220 L1052 176 H1108 L1100 220 Z" fill={c.seat} stroke={c.line} stroke-width="3" />
  {#each [-60, -30, 0, 30, 60] as a}<path d="M1080 176 q{a * 0.6} -40 {a * 1.4} -60" fill="none" stroke={c.plant} stroke-width="9" stroke-linecap="round" />{/each}
  <!-- The row of chairs. -->
  {#each Array.from({ length: 9 }, (_, i) => i) as i}
    {@const x = 40 + i * 110}
    {#if x < 1000}
      <path d="M{x} 150 V220 M{x + 70} 150 V220" stroke={c.line} stroke-width="5" />
      <rect x={x - 4} y="140" width="78" height="44" rx="6" fill={c.seat} stroke={c.line} stroke-width="3" />
      <rect x={x - 6} y="182" width="82" height="10" rx="3" fill={c.wood} stroke={c.line} stroke-width="3" />
    {/if}
  {/each}
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 12 }, (_, i) => i) as i}<path d="M{i * 100} 220 L{i * 100 - 30} 260" stroke={c.line} stroke-width="1.5" opacity="0.35" />{/each}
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
