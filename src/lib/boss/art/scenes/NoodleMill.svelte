<script lang="ts" module>
  // "The Night Noodle Mill": the Knotmonger's arena. A red-brick factory floor: copper pipes breathing steam, noodles
  // drying on poles, a round factory window, and a conveyor carrying paired wicker baskets. Warm brick by day,
  // ember-dark at night. Fixed colors: they belong to this arena, not the color theme.
  export const MILL = {
    light: { wall: '#f1d5ca', brick: '#e4b6a6', line: '#8e4b3b', copper: '#c27c4a', steam: '#ffffff', noodle: '#f2d49b', belt: '#6b5a55', basket: '#c99b5f', window: '#fbe8c4', floor: '#d9a996' },
    dark: { wall: '#3a1f1d', brick: '#4b2824', line: '#1d0f0e', copper: '#8f5532', steam: '#9a8681', noodle: '#a88e5c', belt: '#2a2120', basket: '#6e5232', window: '#2a3550', floor: '#2d1816' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(MILL[mode]);
</script>

{#snippet steam(x: number, y: number, s: number)}
  <g transform="translate({x} {y}) scale({s})" fill={c.steam} stroke={c.line} stroke-width="1.5" opacity="0.8">
    <circle cx="0" cy="0" r="12" /><circle cx="14" cy="-8" r="10" /><circle cx="26" cy="-2" r="11" /><circle cx="12" cy="6" r="9" />
  </g>
{/snippet}

{#snippet rack(x: number)}
  <g stroke={c.line} stroke-width="2">
    <path d="M{x} 70 H{x + 120}" stroke-width="5" stroke-linecap="round" />
    {#each [8, 22, 36, 50, 64, 78, 92, 106] as dx}
      <path d="M{x + dx} 70 C{x + dx - 4} 100 {x + dx + 4} 120 {x + dx} {130 + (dx % 3) * 8}" fill="none" stroke={c.noodle} stroke-width="3" />
    {/each}
  </g>
{/snippet}

{#snippet basket(x: number)}
  <path d="M{x} 196 h30 l-4 18 h-22 Z" fill={c.basket} stroke={c.line} stroke-width="2" stroke-linejoin="round" />
  <path d="M{x + 3} 202 h24 M{x + 4} 208 h22" stroke={c.line} stroke-width="1.2" />
  <path d="M{x + 8} 196 C{x + 10} 186 {x + 20} 186 {x + 22} 196" fill="none" stroke={c.noodle} stroke-width="3" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="noodle-mill" data-mode={mode}>
  <defs>
    <pattern id="{uid}-brick" width="60" height="30" patternUnits="userSpaceOnUse">
      <rect width="60" height="30" fill={c.wall} />
      <path d="M0 15 H60 M0 30 H60 M30 0 V15 M0 15 V30 M60 15 V30" stroke={c.brick} stroke-width="3" />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-brick)" />
  <!-- Round factory window. -->
  <circle cx="600" cy="96" r="54" fill={c.window} stroke={c.line} stroke-width="5" />
  <path d="M546 96 H654 M600 42 V150" stroke={c.line} stroke-width="4" />
  <!-- Copper pipes across the top, breathing steam. -->
  <path d="M0 30 H1200 M0 48 H420 C440 48 440 70 460 70 H760 C780 70 780 48 800 48 H1200" fill="none" stroke={c.line} stroke-width="14" />
  <path d="M0 30 H1200 M0 48 H420 C440 48 440 70 460 70 H760 C780 70 780 48 800 48 H1200" fill="none" stroke={c.copper} stroke-width="8" />
  {#each [140, 330, 870, 1060] as x}<rect x={x - 6} y="22" width="12" height="34" fill={c.copper} stroke={c.line} stroke-width="2" />{/each}
  {@render steam(470, 90, 1.1)}
  {@render steam(720, 92, 0.9)}
  {@render rack(150)}
  {@render rack(930)}
  <!-- The conveyor with paired baskets. -->
  <path d="M0 214 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <rect x="330" y="212" width="540" height="12" rx="6" fill={c.belt} stroke={c.line} stroke-width="2" />
  {#each [340, 470, 600, 730, 856] as x}<circle cx={x} cy="218" r="4" fill={c.copper} stroke={c.line} stroke-width="1.5" />{/each}
  {@render basket(380)}{@render basket(414)}
  {@render basket(640)}{@render basket(674)}
  <path d="M0 236 H1200" stroke={c.line} stroke-width="2" opacity="0.5" />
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
