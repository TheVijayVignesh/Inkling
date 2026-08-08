<script lang="ts" module>
  // Day and dusk palettes. Fixed colors (they belong to this boss's arena, not to the color theme).
  export const DESERT = {
    light: {
      skyTop: '#fbe9c6',
      sky: '#f7d6a2',
      dots: '#f0c487',
      sun: '#fff4d9',
      mesa: '#ecbd8a',
      dune: '#efc690',
      ground: '#e8b97c',
      line: '#b47b4c',
      books: ['#8fb29a', '#d99a8f', '#e9c46a', '#9db4d6'],
    },
    dark: {
      skyTop: '#2f2a48',
      sky: '#4f3d5f',
      dots: '#5c4a6e',
      sun: '#f1e2b4',
      mesa: '#4a3a56',
      dune: '#5d4658',
      ground: '#523e4e',
      line: '#2a2034',
      books: ['#5f7d6b', '#8f5f5a', '#9c8448', '#62728f'],
    },
  };
</script>

<script lang="ts">
  // "The Due-Date Desert": The Phantom Fine's arena. A vintage-cartoon desert where overdue books end up: a soft
  // sky with halftone dots and a big low sun (a moon at dusk), distant mesas, dunes, cacti made of stacked books,
  // a crumpled-paper tumbleweed and a library signpost. Static scenery, kept low-contrast behind the characters.
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(DESERT[mode]);
</script>

{#snippet bookCactus(x: number, y: number, s: number)}
  <!-- A saguaro of stacked books: trunk and two arms, spines facing out. -->
  <g transform="translate({x} {y}) scale({s})" stroke={c.line} stroke-width="2" stroke-linejoin="round">
    <rect x="-9" y="-70" width="18" height="12" rx="2" fill={c.books[0]} />
    <rect x="-10" y="-58" width="20" height="13" rx="2" fill={c.books[1]} />
    <rect x="-9" y="-45" width="18" height="12" rx="2" fill={c.books[2]} />
    <rect x="-10" y="-33" width="20" height="14" rx="2" fill={c.books[3]} />
    <rect x="-9" y="-19" width="18" height="19" rx="2" fill={c.books[0]} />
    <rect x="-28" y="-44" width="18" height="10" rx="2" fill={c.books[1]} />
    <rect x="-28" y="-56" width="10" height="12" rx="2" fill={c.books[3]} />
    <rect x="10" y="-36" width="18" height="10" rx="2" fill={c.books[2]} />
    <rect x="18" y="-50" width="10" height="14" rx="2" fill={c.books[0]} />
    <path d="M-5 -64 H5 M-6 -52 H6 M-5 -39 H5 M-6 -26 H6" stroke-width="1.2" />
  </g>
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="due-date-desert" data-mode={mode}>
  <defs>
    <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={c.skyTop} />
      <stop offset="1" stop-color={c.sky} />
    </linearGradient>
    <pattern id="{uid}-dots" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="1.6" fill={c.dots} />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-sky)" />
  <rect width="1200" height="200" fill="url(#{uid}-dots)" opacity="0.55" />
  <!-- Big low sun (moon at dusk), halftone-dotted. -->
  <circle cx="600" cy="170" r="92" fill={c.sun} stroke={c.line} stroke-width="2" opacity="0.9" />
  <circle cx="600" cy="170" r="92" fill="url(#{uid}-dots)" opacity="0.35" />
  <!-- Distant mesas. -->
  <path d="M0 196 L40 196 L60 150 L150 150 L172 196 L320 196 L336 168 L390 168 L404 196 L800 196 L818 160 L900 160 L922 196 L1200 196 V260 H0 Z" fill={c.mesa} stroke={c.line} stroke-width="2" stroke-linejoin="round" />
  <!-- Dunes and the ground. -->
  <path d="M0 210 C120 186 240 206 360 200 C500 192 560 214 700 206 C840 198 960 186 1200 206 V260 H0 Z" fill={c.dune} stroke={c.line} stroke-width="2" />
  <path d="M0 232 C200 222 400 236 600 230 C800 224 1000 236 1200 228 V260 H0 Z" fill={c.ground} stroke={c.line} stroke-width="2" />
  <path d="M120 244 h10 M300 250 h6 M470 242 h12 M690 248 h8 M880 244 h10 M1040 250 h8" stroke={c.line} stroke-width="2" stroke-linecap="round" />
  <!-- Scenery: book cacti, a library signpost, a paper tumbleweed, two far-off crows. -->
  {@render bookCactus(300, 232, 0.95)}
  {@render bookCactus(1110, 232, 0.8)}
  <g stroke={c.line} stroke-width="2" stroke-linejoin="round" transform="translate(-300 0) rotate(-6 760 232)">
    <rect x="757" y="176" width="6" height="58" fill={c.books[2]} />
    <path d="M730 182 H800 L810 191 L800 200 H730 Z" fill={c.skyTop} />
    <text x="766" y="195" text-anchor="middle" font-size="11" font-family="Bangers, Impact, sans-serif" fill={c.line} stroke="none">LIBRARY 3 MI</text>
  </g>
  <g transform="translate(660 230)" stroke={c.line} stroke-width="2" fill={c.skyTop}>
    <path d="M-12 0 L-14 -12 L-4 -18 L8 -14 L14 -4 L8 4 L-4 6 Z" />
    <path d="M-8 -10 L4 -2 M0 -16 L-2 2 M8 -8 L-10 -2" fill="none" stroke-width="1.2" />
  </g>
  <path d="M880 70 q6 -6 12 0 q6 -6 12 0 M930 52 q5 -5 10 0 q5 -5 10 0" fill="none" stroke={c.line} stroke-width="2.4" stroke-linecap="round" />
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
