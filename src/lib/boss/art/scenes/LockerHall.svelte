<script lang="ts" module>
  // "The Freight Locker Hall": the Clerk's arena. Concrete and steel: rows of numbered lockers behind narrow barred
  // gates, caged lamps throwing sodium light, a freight cart, and a hazard-striped loading edge. Cool concrete grey by
  // day, near-black under amber lamps at night. Fixed colors: they belong to this arena, not the color theme.
  export const LOCKERS = {
    light: { wall: '#e2e2de', line: '#3b3f44', locker: '#9aa5ad', lockerDk: '#7d8890', gate: '#5b6168', glow: '#ffd27a', hazard: '#f2c230', floor: '#c9cac4', cart: '#8a5a2b' },
    dark: { wall: '#222428', line: '#0b0c0e', locker: '#3e454c', lockerDk: '#30363c', gate: '#15181b', glow: '#ffb84a', hazard: '#b88f1c', floor: '#1a1b1e', cart: '#4a3016' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(LOCKERS[mode]);
</script>

{#snippet bank(x: number, n: number, start: number)}
  {#each Array.from({ length: n }, (_, i) => i) as i}
    <rect x={x + i * 44} y="60" width="40" height="150" fill={i % 2 ? c.locker : c.lockerDk} stroke={c.line} stroke-width="2" />
    <path d="M{x + i * 44 + 8} 74 h24 M{x + i * 44 + 8} 80 h24 M{x + i * 44 + 8} 86 h24" stroke={c.line} stroke-width="1.5" />
    <text x={x + i * 44 + 20} y="110" text-anchor="middle" font-size="11" font-family="IBM Plex Mono, monospace" fill={c.line}>{start + i}</text>
    <rect x={x + i * 44 + 30} y="128" width="5" height="12" fill={c.line} />
  {/each}
{/snippet}

{#snippet lamp(x: number)}
  <path d="M{x} 0 V24" stroke={c.line} stroke-width="2" />
  <path d="M{x - 70} 120 L{x - 14} 36 H{x + 14} L{x + 70} 120 Z" fill={c.glow} opacity="0.18" />
  <circle cx={x} cy="34" r="10" fill={c.glow} stroke={c.line} stroke-width="2" />
  <path d="M{x - 10} 34 h20 M{x} 24 v20" stroke={c.line} stroke-width="1.5" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="locker-hall" data-mode={mode}>
  <defs>
    <pattern id="{uid}-hazard" width="28" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-40)">
      <rect width="28" height="14" fill={c.hazard} /><rect width="14" height="14" fill={c.line} />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill={c.wall} />
  {@render bank(40, 5, 2147483640)}
  {@render bank(940, 5, 3000000000)}
  <!-- The narrow gates in the middle. -->
  <g stroke={c.gate} stroke-width="4">
    {#each Array.from({ length: 14 }, (_, i) => 420 + i * 26) as x}<path d="M{x} 70 V210" />{/each}
    <path d="M410 70 H790 M410 140 H790" stroke-width="6" />
  </g>
  {@render lamp(330)}
  {@render lamp(870)}
  <!-- Freight cart. -->
  <g stroke={c.line} stroke-width="2">
    <rect x="700" y="176" width="70" height="26" fill={c.cart} />
    <circle cx="712" cy="206" r="6" fill={c.gate} /><circle cx="758" cy="206" r="6" fill={c.gate} />
    <path d="M770 180 L790 160" stroke-width="4" />
  </g>
  <rect y="212" width="1200" height="10" fill="url(#{uid}-hazard)" />
  <path d="M0 222 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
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
