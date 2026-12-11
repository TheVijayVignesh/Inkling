<script lang="ts">
  // "The Watchmaker's Bench": the Overwound Watch's arena. A teal workshop at night: a long-case clock, a hanging lamp,
  // a pegboard of tools and a felt-topped bench with trays of tiny gears and a loupe.
  import { BENCH } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(BENCH[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="watchmakers-bench" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <!-- The long-case clock. -->
  <rect x="120" y="14" width="120" height="206" rx="8" fill={c.clock} stroke={c.line} stroke-width="5" />
  <path d="M110 22 Q180 -10 250 22" fill={c.clockB} stroke={c.line} stroke-width="4" />
  <circle cx="180" cy="66" r="40" fill={c.face} stroke={c.line} stroke-width="4" />
  {#each Array.from({ length: 12 }, (_, i) => i) as k}
    <path d="M{180 + 32 * Math.sin((k * Math.PI) / 6)} {66 - 32 * Math.cos((k * Math.PI) / 6)} L{180 + 37 * Math.sin((k * Math.PI) / 6)} {66 - 37 * Math.cos((k * Math.PI) / 6)}" stroke={c.line} stroke-width="2.5" />
  {/each}
  <path d="M180 66 V40 M180 66 L198 76" stroke={c.line} stroke-width="3.5" stroke-linecap="round" />
  <rect x="150" y="120" width="60" height="86" rx="30" fill={c.clockB} stroke={c.line} stroke-width="3" />
  <path d="M180 124 L172 186" stroke={c.line} stroke-width="3" /><circle cx="172" cy="190" r="12" fill={c.gold} stroke={c.line} stroke-width="3" />
  <!-- A pegboard of tools. -->
  <rect x="400" y="30" width="300" height="100" fill={c.teal} stroke={c.line} stroke-width="4" opacity="0.85" />
  {#each Array.from({ length: 30 }, (_, i) => i) as i}<circle cx={416 + (i % 10) * 30} cy={44 + Math.floor(i / 10) * 32} r="2.5" fill={c.line} opacity="0.5" />{/each}
  <path d="M440 44 v60 M436 104 h8" stroke={c.line} stroke-width="4" stroke-linecap="round" />
  <path d="M500 44 l10 56 l-20 0 Z" fill={c.gold} stroke={c.line} stroke-width="3" stroke-linejoin="round" />
  <path d="M570 44 v36 q-12 10 0 20 q12 -10 0 -20" fill="none" stroke={c.line} stroke-width="4" />
  <circle cx="650" cy="80" r="22" fill="none" stroke={c.line} stroke-width="5" /><path d="M650 58 v-14" stroke={c.line} stroke-width="4" />
  <!-- The hanging lamp. -->
  <path d="M900 0 V40" stroke={c.line} stroke-width="3" />
  <path d="M870 70 L880 40 H920 L930 70 Z" fill={c.teal} stroke={c.line} stroke-width="4" stroke-linejoin="round" />
  <path d="M870 70 L800 150 H1000 L930 70 Z" fill={c.lamp} opacity="0.35" />
  <!-- The bench: felt top, trays of gears, a loupe. -->
  <rect x="760" y="150" width="420" height="14" fill={c.bench} stroke={c.line} stroke-width="3.5" />
  <rect x="770" y="138" width="400" height="12" fill={c.felt} stroke={c.line} stroke-width="2.5" />
  {#each [0, 1, 2] as t}
    <rect x={790 + t * 120} y="122" width="90" height="16" rx="3" fill={c.face} stroke={c.line} stroke-width="2.5" />
    {#each [0, 1, 2, 3] as g}<circle cx={804 + t * 120 + g * 20} cy="128" r={4 + (g % 2) * 2} fill={c.gold} stroke={c.line} stroke-width="1.6" stroke-dasharray="2 1.5" />{/each}
  {/each}
  <path d="M1130 136 l-10 -14 h20 Z" fill={c.line} /><circle cx="1130" cy="114" r="10" fill={c.face} stroke={c.line} stroke-width="3" />
  <path d="M790 164 V220 M1150 164 V220" stroke={c.line} stroke-width="8" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 16 }, (_, i) => i) as i}<path d="M0 {226 + (i % 4) * 9} H1200" stroke={c.line} stroke-width="1" opacity="0.15" />{/each}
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
