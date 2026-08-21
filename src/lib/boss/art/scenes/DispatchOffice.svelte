<script lang="ts" module>
  // "The Dispatch Office": the Metronome's arena. An olive-papered office where jobs wait: a wall of clocks each
  // showing a different time, pigeonholes stuffed with dockets, a pneumatic tube along the ceiling, a desk with a
  // ticker-tape machine, and wooden boards. Olive and mustard by day, dark umber at night under one desk lamp.
  export const DISPATCH = {
    light: { wall: '#ece9c6', paper: '#dedaa8', line: '#4f4a1f', clock: '#fbf8e8', brass: '#cfa03a', wood: '#a8773e', woodDk: '#7d5428', tube: '#9aa5ad', docket: '#f4ead0', glow: '#ffe08a' },
    dark: { wall: '#23240f', paper: '#2c2d14', line: '#0c0c04', clock: '#cfc9a6', brass: '#a07a28', wood: '#4a3418', woodDk: '#33230f', tube: '#4a5258', docket: '#a9a084', glow: '#ffc24a' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(DISPATCH[mode]);
  const CLOCKS: [number, number, number, number][] = [
    [430, 70, 22, 1], [490, 60, 16, 4], [540, 84, 20, 7], [600, 62, 26, 10], [664, 82, 18, 2], [716, 64, 22, 5], [770, 86, 16, 9],
    [460, 126, 16, 11], [520, 134, 22, 3], [586, 128, 18, 8], [650, 136, 24, 6], [720, 128, 18, 12],
  ];
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="dispatch-office" data-mode={mode}>
  <defs>
    <pattern id="{uid}-paper" width="40" height="40" patternUnits="userSpaceOnUse">
      <rect width="40" height="40" fill={c.wall} /><path d="M20 0 V40" stroke={c.paper} stroke-width="8" />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-paper)" />
  <!-- Pneumatic tube along the ceiling. -->
  <path d="M0 20 H1200" stroke={c.line} stroke-width="16" />
  <path d="M0 20 H1200" stroke={c.tube} stroke-width="11" />
  {#each [200, 600, 1000] as x}<rect x={x - 8} y="10" width="16" height="20" fill={c.brass} stroke={c.line} stroke-width="2" />{/each}
  <!-- The wall of waiting clocks, all telling different times. -->
  {#each CLOCKS as [x, y, r, h]}
    <circle cx={x} cy={y} r={r} fill={c.clock} stroke={c.line} stroke-width="3" />
    <path d="M{x} {y} L{x + Math.sin((h * Math.PI) / 6) * r * 0.55} {y - Math.cos((h * Math.PI) / 6) * r * 0.55} M{x} {y} L{x} {y - r * 0.8}" stroke={c.line} stroke-width="2" stroke-linecap="round" />
  {/each}
  <!-- Pigeonholes with dockets. -->
  {#each [40, 1000] as px}
    <rect x={px} y="50" width="160" height="120" fill={c.wood} stroke={c.line} stroke-width="3" />
    {#each [0, 1, 2, 3] as col}{#each [0, 1, 2] as row}
      <rect x={px + 8 + col * 38} y={58 + row * 38} width="32" height="32" fill={c.woodDk} stroke={c.line} stroke-width="1.5" />
      {#if (col + row) % 2 === 0}<rect x={px + 12 + col * 38} y={66 + row * 38} width="24" height="20" fill={c.docket} stroke={c.line} stroke-width="1" />{/if}
    {/each}{/each}
  {/each}
  <!-- Desk with a ticker-tape machine under a lamp. -->
  <ellipse cx="300" cy="190" rx="70" ry="30" fill={c.glow} opacity="0.25" />
  <rect x="240" y="178" width="130" height="10" fill={c.wood} stroke={c.line} stroke-width="2" />
  <path d="M250 188 V214 M360 188 V214" stroke={c.line} stroke-width="4" />
  <path d="M286 178 V162 C286 150 310 150 310 162 V178 Z" fill={c.brass} stroke={c.line} stroke-width="2" />
  <path d="M310 168 C330 170 336 186 356 182" fill="none" stroke={c.docket} stroke-width="5" />
  <path d="M0 214 H1200 V260 H0 Z" fill={c.wood} stroke={c.line} stroke-width="2" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as i}<path d="M{i * 130} 214 V260" stroke={c.woodDk} stroke-width="2" />{/each}
  <path d="M0 236 H1200" stroke={c.woodDk} stroke-width="2" />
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
