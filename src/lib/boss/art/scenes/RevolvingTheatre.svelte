<script lang="ts" module>
  // "The Revolving Theatre": the Latch's arena. A theatre entrance in violet and crimson: a bulb-lit marquee, a
  // revolving glass door, playbills, velvet ropes on brass posts and a red carpet. Lavender dusk by day, deep violet
  // night with the bulbs blazing. Fixed colors: they belong to this arena, not the color theme.
  export const THEATRE = {
    light: { wall: '#e6e0f4', panel: '#d5cbec', line: '#3d2a5e', marquee: '#5a3a86', bulb: '#fff1a8', gold: '#e0b13a', glass: '#c9d8ee', carpet: '#a3263a', floor: '#cfc3e6', bill: '#f4ead0' },
    dark: { wall: '#1a1530', panel: '#221b3e', line: '#0a0716', marquee: '#3a2560', bulb: '#ffe680', gold: '#c4962c', glass: '#2d3a5c', carpet: '#6e1424', floor: '#15112a', bill: '#c9bf9e' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(THEATRE[mode]);
</script>

{#snippet post(x: number)}
  <path d="M{x} 214 V178" stroke={c.gold} stroke-width="6" stroke-linecap="round" />
  <circle cx={x} cy="176" r="6" fill={c.gold} stroke={c.line} stroke-width="2" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="revolving-theatre" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [40, 180, 920, 1060] as x}
    <rect x={x} y="70" width="100" height="130" fill={c.panel} stroke={c.line} stroke-width="2" />
    <rect x={x + 14} y="84" width="72" height="96" fill={c.bill} stroke={c.line} stroke-width="2" />
    <path d="M{x + 24} 100 h52 M{x + 24} 112 h40 M{x + 30} 150 a20 20 0 0 1 40 0" fill="none" stroke={c.marquee} stroke-width="3" />
  {/each}
  <!-- The marquee, bulbs all round. -->
  <rect x="420" y="14" width="360" height="60" rx="6" fill={c.marquee} stroke={c.line} stroke-width="4" />
  {#each Array.from({ length: 18 }, (_, i) => 432 + i * 19.5) as x}<circle cx={x} cy="22" r="4" fill={c.bulb} /><circle cx={x} cy="66" r="4" fill={c.bulb} />{/each}
  <text x="600" y="54" text-anchor="middle" font-size="26" font-family="Bangers, Impact, sans-serif" fill={c.bulb}>TONIGHT</text>
  <!-- The revolving door. -->
  <path d="M520 214 V100 C520 84 680 84 680 100 V214 Z" fill={c.panel} stroke={c.line} stroke-width="4" />
  <path d="M540 210 V112 H600 V210 Z M604 210 V112 H660 V210 Z" fill={c.glass} stroke={c.line} stroke-width="3" />
  <path d="M600 96 V214" stroke={c.gold} stroke-width="5" />
  <path d="M0 214 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <path d="M500 214 H700 L760 260 H440 Z" fill={c.carpet} stroke={c.line} stroke-width="2" />
  {@render post(380)}{@render post(470)}{@render post(730)}{@render post(820)}
  <path d="M380 184 Q425 204 470 184 M730 184 Q775 204 820 184" fill="none" stroke={c.carpet} stroke-width="6" />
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
