<script lang="ts" module>
  // "The Midnight Reading Room": the Folio's arena. Emerald library walls, shelves of book spines, green banker's
  // lamps pooling light, an arched window, a card catalogue with drawers left open, and a floor laid out like a table
  // grid. Pale emerald by day, deep green after closing. Fixed colors: they belong to this arena, not the color theme.
  export const ROOM = {
    light: { wall: '#d5e8dc', panel: '#c2dccb', line: '#2f5a46', shelf: '#7a5236', lamp: '#2f7d5b', glow: '#fff2b8', floor: '#c4dccb', grid: '#9fc2ad', window: '#eef6f0', books: ['#9c3d3d', '#3d5a9c', '#c99b3a', '#4f7d5a', '#7a4f8c'] },
    dark: { wall: '#0f2a20', panel: '#14342a', line: '#06140f', shelf: '#3b2718', lamp: '#1f5a40', glow: '#ffe08a', floor: '#13261d', grid: '#1f3a2c', window: '#1c2b48', books: ['#6b2a2a', '#2a3d6b', '#8a6a28', '#355540', '#553663'] },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(ROOM[mode]);
</script>

{#snippet shelf(x: number, w: number)}
  <rect x={x} y="40" width={w} height="150" fill={c.shelf} stroke={c.line} stroke-width="2" />
  {#each [44, 92, 140] as y}
    {#each Array.from({ length: Math.floor((w - 8) / 12) }, (_, i) => i) as i}
      <rect x={x + 4 + i * 12} y={y + (i % 3) * 3} width="10" height={44 - (i % 3) * 3} fill={c.books[i % 5]} stroke={c.line} stroke-width="1" />
    {/each}
    <path d="M{x} {y + 44} h{w}" stroke={c.line} stroke-width="3" />
  {/each}
{/snippet}

{#snippet lamp(x: number)}
  <ellipse cx={x} cy="168" rx="70" ry="40" fill={c.glow} opacity="0.3" />
  <path d="M{x} 150 V176 M{x - 12} 178 h24" stroke={c.line} stroke-width="3" />
  <path d="M{x - 22} 150 C{x - 20} 134 {x + 20} 134 {x + 22} 150 Z" fill={c.lamp} stroke={c.line} stroke-width="2" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="reading-room" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [0, 300, 600, 900] as x}<rect x={x + 20} y="10" width="260" height="190" fill={c.panel} stroke={c.line} stroke-width="1.5" opacity="0.6" />{/each}
  <!-- Arched window. -->
  <path d="M560 190 V90 C560 40 640 40 640 90 V190 Z" fill={c.window} stroke={c.line} stroke-width="4" />
  <path d="M600 52 V190 M560 120 H640" stroke={c.line} stroke-width="3" />
  {@render shelf(20, 170)}
  {@render shelf(1010, 170)}
  <!-- Card catalogue, drawers left open. -->
  <g stroke={c.line} stroke-width="2">
    <rect x="780" y="120" width="120" height="80" fill={c.shelf} />
    {#each [0, 1, 2, 3] as r}{#each [0, 1, 2] as k}
      <rect x={786 + k * 38} y={126 + r * 18} width="32" height="14" fill={c.books[2]} transform={r === 1 && k === 1 ? 'translate(-6 0)' : ''} />
    {/each}{/each}
  </g>
  {@render lamp(330)}
  {@render lamp(870)}
  <path d="M260 178 h120 M820 178 h120" stroke={c.shelf} stroke-width="8" />
  <!-- Floor laid out like a table grid. -->
  <path d="M0 210 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 21 }, (_, i) => i * 60) as x}<path d="M{x} 210 L{x - 30 + (x - 600) * 0.08} 260" stroke={c.grid} stroke-width="2" />{/each}
  <path d="M0 230 H1200 M0 246 H1200" stroke={c.grid} stroke-width="2" />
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
