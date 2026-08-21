<script lang="ts" module>
  // "The All-Night Café": the Snuffer's arena. Striped amber wallpaper, a wide rain-streaked window onto the street,
  // pendant lamps, little tables each with an oil lamp meant to burn all evening, and a checkered floor. Honey and
  // cream by day, coffee-dark and lamp-lit at night. Fixed colors: they belong to this arena, not the color theme.
  export const CAFE = {
    light: { wall: '#f7ecc2', stripe: '#eedc9f', line: '#7a5420', window: '#cfe0ea', street: '#a9bfcc', table: '#8a5a2b', glow: '#ffd36a', flame: '#ffb703', floorA: '#f3e3c0', floorB: '#c79a5a', awning: '#b23a2e' },
    dark: { wall: '#2a1d10', stripe: '#33240f', line: '#120b04', window: '#18233a', street: '#26324c', table: '#4a2f16', glow: '#ffc24a', flame: '#ffb703', floorA: '#3a2a16', floorB: '#20160b', awning: '#7a221b' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(CAFE[mode]);
</script>

{#snippet table(x: number)}
  <ellipse cx={x} cy="176" rx="60" ry="34" fill={c.glow} opacity="0.28" />
  <path d="M{x - 34} 186 h68 M{x} 186 V214 M{x - 16} 214 h32" stroke={c.line} stroke-width="3" />
  <rect x={x - 36} y="182" width="72" height="6" rx="2" fill={c.table} stroke={c.line} stroke-width="2" />
  <path d="M{x - 6} 182 V168 C{x - 8} 160 {x + 8} 160 {x + 6} 168 V182 Z" fill="none" stroke={c.line} stroke-width="2" />
  <path d="M{x} 170 C{x - 4} 166 {x - 3} 160 {x} 155 C{x + 3} 160 {x + 4} 166 {x} 170 Z" fill={c.flame} stroke={c.line} stroke-width="1.2" />
{/snippet}

{#snippet pendant(x: number)}
  <path d="M{x} 0 V40" stroke={c.line} stroke-width="2" />
  <ellipse cx={x} cy="60" rx="34" ry="22" fill={c.glow} opacity="0.3" />
  <path d="M{x - 18} 52 C{x - 16} 40 {x + 16} 40 {x + 18} 52 Z" fill={c.awning} stroke={c.line} stroke-width="2" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="all-night-cafe" data-mode={mode}>
  <defs>
    <pattern id="{uid}-stripes" width="36" height="20" patternUnits="userSpaceOnUse">
      <rect width="36" height="20" fill={c.wall} /><rect width="14" height="20" fill={c.stripe} />
    </pattern>
    <pattern id="{uid}-rain" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(10)">
      <path d="M6 0 v10 M20 14 v9" stroke={c.wall} stroke-width="1.4" opacity="0.5" />
    </pattern>
    <pattern id="{uid}-checks" width="40" height="40" patternUnits="userSpaceOnUse">
      <rect width="40" height="40" fill={c.floorA} /><rect width="20" height="20" fill={c.floorB} /><rect x="20" y="20" width="20" height="20" fill={c.floorB} />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-stripes)" />
  <!-- The wide window onto the rainy street, under a scalloped awning edge. -->
  <rect x="380" y="40" width="440" height="140" fill={c.window} stroke={c.line} stroke-width="5" />
  <path d="M380 150 h440 M396 150 v-34 h40 v34 M470 150 v-50 h56 v50 M680 150 v-44 h44 v44 M750 150 v-24 h50 v24" fill={c.street} stroke={c.line} stroke-width="2" />
  <rect x="380" y="40" width="440" height="140" fill="url(#{uid}-rain)" />
  <path d="M600 40 V180 M380 110 H820" stroke={c.line} stroke-width="4" />
  <path d="M370 40 h460 v-14 h-460 Z" fill={c.awning} stroke={c.line} stroke-width="2" />
  {@render pendant(200)}
  {@render pendant(1000)}
  <path d="M0 214 H1200 V260 H0 Z" fill="url(#{uid}-checks)" />
  <path d="M0 214 H1200" stroke={c.line} stroke-width="3" />
  {@render table(300)}
  {@render table(900)}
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
