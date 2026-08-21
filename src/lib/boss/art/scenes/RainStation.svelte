<script lang="ts" module>
  // "The Midnight Baggage Station": the Ronin's arena. A country rail platform in the rain: layered mountains in mist,
  // bamboo, a tiled station eave hung with red paper lanterns, a winding wooden baggage chute and wet planks.
  // Misty blue-grey by day, deep indigo at night. Fixed colors: they belong to this arena, not the color theme.
  export const RAIN = {
    light: { sky: '#dfe5ee', skyTop: '#c9d3e2', far: '#b4c0d4', near: '#9aa9c2', plank: '#a8a29a', wet: '#8f8a84', line: '#5f6b86', lantern: '#d8574f', glow: '#f6d8a8', bamboo: '#8fa98a', rain: '#7d8db0', moon: '#f4f1e6' },
    dark: { sky: '#1c2142', skyTop: '#11142b', far: '#272d55', near: '#323a66', plank: '#3b3a4a', wet: '#2e2d3c', line: '#0b0d1c', lantern: '#c2413b', glow: '#ffcf7a', bamboo: '#3c5248', rain: '#5b6aa6', moon: '#e9e4cf' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(RAIN[mode]);
</script>

{#snippet lantern(x: number, y: number)}
  <path d="M{x} {y - 18} V{y - 8}" stroke={c.line} stroke-width="2" />
  <ellipse cx={x} cy={y + 6} rx="20" ry="22" fill={c.glow} opacity="0.35" />
  <ellipse cx={x} cy={y + 6} rx="11" ry="14" fill={c.lantern} stroke={c.line} stroke-width="2" />
  <path d="M{x - 10} {y + 1} H{x + 10} M{x - 10} {y + 11} H{x + 10}" stroke={c.line} stroke-width="1.2" />
  <rect x={x - 5} y={y - 10} width="10" height="3" fill={c.line} />
{/snippet}

{#snippet bamboo(x: number, h: number)}
  <g stroke={c.line} stroke-width="1.6">
    <rect x={x} y={230 - h} width="9" height={h} fill={c.bamboo} />
    {#each [0.2, 0.45, 0.7] as t}<path d="M{x} {230 - h * t} h9" />{/each}
    <path d="M{x + 9} {230 - h * 0.6} q14 -10 24 -4 q-12 2 -24 4 Z" fill={c.bamboo} />
  </g>
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="rain-station" data-mode={mode}>
  <defs>
    <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={c.skyTop} />
      <stop offset="1" stop-color={c.sky} />
    </linearGradient>
    <pattern id="{uid}-rain" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
      <path d="M8 0 v12 M28 18 v10" stroke={c.rain} stroke-width="1.5" stroke-linecap="round" />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-sky)" />
  <circle cx="560" cy="62" r="34" fill={c.moon} opacity={mode === 'dark' ? 0.9 : 0.6} />
  <!-- Mountains in two layers of mist. -->
  <path d="M0 170 L90 110 L170 150 L260 92 L380 160 L470 120 L560 166 L700 104 L820 158 L930 118 L1040 160 L1120 126 L1200 150 V260 H0 Z" fill={c.far} />
  <path d="M0 196 L120 156 L230 186 L350 150 L470 190 L620 160 L760 192 L900 156 L1030 188 L1200 170 V260 H0 Z" fill={c.near} />
  <!-- The winding baggage chute, far back. -->
  <path d="M760 96 C820 96 820 130 760 130 C700 130 700 166 780 166 L860 166" fill="none" stroke={c.line} stroke-width="14" stroke-linecap="round" opacity="0.45" />
  <path d="M760 96 C820 96 820 130 760 130 C700 130 700 166 780 166 L860 166" fill="none" stroke={c.plank} stroke-width="8" stroke-linecap="round" opacity="0.6" />
  <!-- Station eave across the top right, with lanterns. -->
  <path d="M780 0 H1200 V30 L1170 46 H800 L780 30 Z" fill={c.line} opacity="0.85" />
  <path d="M800 46 H1170" stroke={c.wet} stroke-width="4" />
  {@render lantern(860, 70)}
  {@render lantern(990, 76)}
  {@render lantern(1120, 68)}
  {@render bamboo(30, 150)}
  {@render bamboo(52, 118)}
  {@render bamboo(1150, 140)}
  <!-- Wet planks with lantern reflections. -->
  <path d="M0 218 H1200 V260 H0 Z" fill={c.plank} stroke={c.line} stroke-width="2" />
  <path d="M0 232 H1200 M0 246 H1200" stroke={c.wet} stroke-width="2" />
  <path d="M150 218 v42 M420 218 v42 M690 218 v42 M960 218 v42" stroke={c.wet} stroke-width="2" />
  <path d="M850 226 h20 M846 238 h28 M980 230 h20 M1110 228 h22" stroke={c.glow} stroke-width="3" stroke-linecap="round" opacity="0.5" />
  <rect width="1200" height="218" fill="url(#{uid}-rain)" opacity="0.7" />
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
