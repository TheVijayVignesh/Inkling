<svelte:options namespace="svg" />

<script lang="ts">
  // The drawings of the eight doors, in the map's comic style (ink outlines, the board's wood, paper, red and rock).
  // part="pattern": the wall around the doorway (an SVG pattern in screen pixels, u = 1% of the screen height);
  // part="left" / "right": the leaves of a two-leaf door (each 300 wide); part="single": a one-leaf door (600 wide).
  // Leaf drawings are in design units: the doorway is 600 wide and h tall.
  let { id, part, h = 800, u = 8 }: { id: string; part: 'pattern' | 'left' | 'right' | 'single'; h?: number; u?: number } = $props();
  const I = '#111';
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  /** Path data written in u (1% of the screen height), scaled to pixels. */
  const U = (d: string) => d.replace(/-?\d+(\.\d+)?/g, (n) => String(+n * u));
</script>

{#if part === 'pattern'}
  {#if id === 'js'}
    <pattern id="dw-{id}" width={u * 40} height={u * 7} patternUnits="userSpaceOnUse">
      <rect width={u * 40} height={u * 7} fill="#fbf3dc" />
      <path d="M0 {u * 7 - 1} H{u * 40}" stroke="#cdbb8e" stroke-width={u * 0.5} />
      <path d="M0 {u * 6.2} H{u * 40}" stroke={I} stroke-width={u * 0.25} opacity=".5" />
      <circle cx={u * 6} cy={u * 3.4} r={u * 0.3} fill="#9a6634" /><circle cx={u * 26} cy={u * 3.4} r={u * 0.3} fill="#9a6634" />
    </pattern>
  {:else if id === 'svelte'}
    <!-- The lighthouse's white tower (round the door there is only white; the red bands are higher up). -->
    <pattern id="dw-{id}" width={u * 12} height={u * 10} patternUnits="userSpaceOnUse">
      <rect width={u * 12} height={u * 10} fill="#ffffff" />
      <path d={U('M0 5 H12 M0 10 H12 M6 0 V5 M0 5 V10 M12 5 V10')} stroke="#e4ded0" stroke-width={u * 0.3} />
    </pattern>
  {:else if id === 'react'}
    <!-- The windmill's paper-white boarding. -->
    <pattern id="dw-{id}" width={u * 9} height={u * 30} patternUnits="userSpaceOnUse">
      <rect width={u * 9} height={u * 30} fill="#fbf3dc" />
      <path d={U('M0.2 0 V30')} stroke="#d8c9a2" stroke-width={u * 0.45} />
      <circle cx={u * 1.4} cy={u * 6} r={u * 0.25} fill="#b9a67a" /><circle cx={u * 1.4} cy={u * 21} r={u * 0.25} fill="#b9a67a" />
    </pattern>
  {:else if id === 'c'}
    <!-- The mountain's rock face, as a cutting shows it: bedded layers with a light lip and a shadow under each ledge,
         broken by a few joints and chips (one wide tile, so the repeat is hard to see). -->
    <pattern id="dw-{id}" width={u * 120} height={u * 48} patternUnits="userSpaceOnUse">
      <rect width={u * 120} height={u * 48} fill="#a79f90" />
      <path d={U('M0 4.0 L6 3.2 L12 2.8 L18 4.1 L24 2.7 L30 3.9 L36 3.5 L42 2.8 L48 3.9 L54 2.8 L60 3.8 L66 3.0 L72 3.1 L78 3.9 L84 4.9 L90 3.3 L96 3.6 L102 4.6 L108 5.4 L114 4.5 L120 4.0 L120 6.2 L114 6.4 L108 7.5 L102 7.3 L96 5.2 L90 4.6 L84 6.3 L78 6.3 L72 5.1 L66 5.6 L60 6.3 L54 4.4 L48 6.9 L42 4.7 L36 5.0 L30 5.4 L24 4.6 L18 7.2 L12 4.1 L6 6.6 L0 6.2 Z M0 17.0 L6 16.5 L12 16.0 L18 17.7 L24 17.4 L30 16.0 L36 17.1 L42 17.0 L48 18.1 L54 17.7 L60 16.3 L66 18.6 L72 15.9 L78 16.9 L84 18.0 L90 16.1 L96 17.2 L102 15.8 L108 17.9 L114 18.2 L120 17.0 L120 19.2 L114 19.5 L108 20.5 L102 17.9 L96 19.0 L90 19.1 L84 21.4 L78 19.5 L72 18.6 L66 19.9 L60 19.0 L54 19.9 L48 21.4 L42 20.0 L36 19.3 L30 18.5 L24 19.9 L18 20.4 L12 17.9 L6 19.6 L0 19.2 Z M0 29.0 L6 28.0 L12 27.9 L18 27.8 L24 29.3 L30 28.1 L36 28.3 L42 28.7 L48 29.7 L54 28.1 L60 28.9 L66 29.1 L72 29.8 L78 29.8 L84 29.9 L90 28.8 L96 29.1 L102 29.0 L108 30.1 L114 30.3 L120 29.0 L120 31.2 L114 33.4 L108 33.0 L102 32.2 L96 30.4 L90 31.4 L84 32.4 L78 32.1 L72 32.6 L66 32.4 L60 31.3 L54 30.1 L48 31.8 L42 29.9 L36 30.1 L30 30.6 L24 31.6 L18 29.6 L12 29.6 L6 29.6 L0 31.2 Z M0 41.0 L6 40.3 L12 40.4 L18 39.6 L24 41.1 L30 39.6 L36 39.6 L42 40.1 L48 40.0 L54 40.5 L60 39.7 L66 39.6 L72 40.1 L78 40.0 L84 40.8 L90 39.9 L96 42.3 L102 41.6 L108 40.3 L114 40.7 L120 41.0 L120 43.2 L114 43.0 L108 41.6 L102 44.0 L96 43.8 L90 42.2 L84 44.1 L78 41.3 L72 41.7 L66 42.7 L60 41.5 L54 42.5 L48 41.4 L42 41.5 L36 41.9 L30 41.8 L24 44.5 L18 42.7 L12 41.9 L6 42.3 L0 43.2 Z')} fill="#958d7e" />
      <path d={U('M0 6.2 L6 6.6 L12 4.1 L18 7.2 L24 4.6 L30 5.4 L36 5.0 L42 4.7 L48 6.9 L54 4.4 L60 6.3 L66 5.6 L72 5.1 L78 6.3 L84 6.3 L90 4.6 L96 5.2 L102 7.3 L108 7.5 L114 6.4 L120 6.2 M0 19.2 L6 19.6 L12 17.9 L18 20.4 L24 19.9 L30 18.5 L36 19.3 L42 20.0 L48 21.4 L54 19.9 L60 19.0 L66 19.9 L72 18.6 L78 19.5 L84 21.4 L90 19.1 L96 19.0 L102 17.9 L108 20.5 L114 19.5 L120 19.2 M0 31.2 L6 29.6 L12 29.6 L18 29.6 L24 31.6 L30 30.6 L36 30.1 L42 29.9 L48 31.8 L54 30.1 L60 31.3 L66 32.4 L72 32.6 L78 32.1 L84 32.4 L90 31.4 L96 30.4 L102 32.2 L108 33.0 L114 33.4 L120 31.2 M0 43.2 L6 42.3 L12 41.9 L18 42.7 L24 44.5 L30 41.8 L36 41.9 L42 41.5 L48 41.4 L54 42.5 L60 41.5 L66 42.7 L72 41.7 L78 41.3 L84 44.1 L90 42.2 L96 43.8 L102 44.0 L108 41.6 L114 43.0 L120 43.2')} fill="none" stroke={I} stroke-width={u * 0.32} stroke-linejoin="round" opacity=".42" />
      <path d={U('M0 4.0 L6 3.2 L12 2.8 L18 4.1 L24 2.7 L30 3.9 L36 3.5 L42 2.8 L48 3.9 L54 2.8 L60 3.8 L66 3.0 L72 3.1 L78 3.9 L84 4.9 L90 3.3 L96 3.6 L102 4.6 L108 5.4 L114 4.5 L120 4.0 M0 17.0 L6 16.5 L12 16.0 L18 17.7 L24 17.4 L30 16.0 L36 17.1 L42 17.0 L48 18.1 L54 17.7 L60 16.3 L66 18.6 L72 15.9 L78 16.9 L84 18.0 L90 16.1 L96 17.2 L102 15.8 L108 17.9 L114 18.2 L120 17.0 M0 29.0 L6 28.0 L12 27.9 L18 27.8 L24 29.3 L30 28.1 L36 28.3 L42 28.7 L48 29.7 L54 28.1 L60 28.9 L66 29.1 L72 29.8 L78 29.8 L84 29.9 L90 28.8 L96 29.1 L102 29.0 L108 30.1 L114 30.3 L120 29.0 M0 41.0 L6 40.3 L12 40.4 L18 39.6 L24 41.1 L30 39.6 L36 39.6 L42 40.1 L48 40.0 L54 40.5 L60 39.7 L66 39.6 L72 40.1 L78 40.0 L84 40.8 L90 39.9 L96 42.3 L102 41.6 L108 40.3 L114 40.7 L120 41.0')} fill="none" stroke="#c0b8a9" stroke-width={u * 0.6} stroke-linejoin="round" />
      <path d={U('M14 6.8 L15.5 11 L14.2 16.2 M52 6 L50.5 11.5 L51.5 17.8 M98 6 L99.5 10 M31 18.9 L33 23 L31.8 28.2 M79 19.8 L77.5 24 L78.6 29.8 M112 19.7 L113 24.5 M8 29.6 L9.5 34 L8.4 40.3 M58 31.6 L56.5 36 M88 31.8 L89.5 36.5 L88.6 39.9 M40 41.7 L41.5 45 L40.6 48 M40.6 0 L41 2.9 M70 42.2 L69 46 M24 10 l3 1.5 M66 24 l-2.5 2 M100 35 l2.5 -1 M20 46 l2 -1')} fill="none" stroke={I} stroke-width={u * 0.32} stroke-linecap="round" stroke-linejoin="round" opacity=".42" />
      <path d={U('M60 9 L66 8 L67 12 Z M20 23 L25 22.5 L24 26 Z M95 36 L100 35.4 L99 38.6 Z M84 10 L88 9.6 L87.4 12.4 Z')} fill="#b7af9f" />
      {#each [[30, 12], [86, 13], [5, 25], [57, 24], [37, 36], [92, 46], [110, 26]] as [x, y] (`${x}${y}`)}<circle cx={u * x} cy={u * y} r={u * 0.5} fill="#8a8275" />{/each}
    </pattern>
  {:else if id === 'cpp'}
    <!-- The castle's pale stone (paper white on the map), in courses. -->
    <pattern id="dw-{id}" width={u * 16} height={u * 12} patternUnits="userSpaceOnUse">
      <rect width={u * 16} height={u * 12} fill="#f7eed6" />
      <path d={U('M0 6 H16 M0 12 H16 M8 0 V6 M0 6 V12 M16 6 V12')} stroke="#cdbf9c" stroke-width={u * 0.4} />
    </pattern>
  {:else if id === 'rust'}
    <!-- The volcano's flank: brown rock in rough faces, dark cracks, a few lava veins. -->
    <pattern id="dw-{id}" width={u * 48} height={u * 36} patternUnits="userSpaceOnUse">
      <rect width={u * 48} height={u * 36} fill="#9a6634" />
      <path d={U('M3 4 L15 2 L18 9 L9 13 L2 10 Z M30 18 L42 16 L45 25 L35 29 L28 25 Z M6 24 L15 23 L17 31 L8 34 Z')} fill="#a8733e" />
      <path d={U('M24 4 L34 3 L37 10 L27 12 Z M40 30 L47 29 L48 35 L41 36 Z M18 16 L25 15 L26 20 L19 21 Z')} fill="#88592c" />
      <path d={U('M0 15 L7 16 L13 14 L18 16 L22 22 M18 9 L24 12 L33 13 L40 11 L48 13 M33 13 L34 17 M17 31 L25 33 L31 31 L37 36 M45 25 L48 24 M0 24 L4 25')} fill="none" stroke={I} stroke-width={u * 0.4} stroke-linecap="round" stroke-linejoin="round" opacity=".55" />
      <path d={U('M24 12.4 L29 13.2 M10 15.6 L13 14.4')} stroke="#e63946" stroke-width={u * 0.35} stroke-linecap="round" opacity=".8" />
    </pattern>
  {:else if id === 'py'}
    <pattern id="dw-{id}" width={u * 18} height={u * 16} patternUnits="userSpaceOnUse">
      <rect width={u * 18} height={u * 16} fill="#3f8f5a" />
      {#each [[3, 4, 30], [12, 3, -25], [8, 11, 60], [16, 12, 10], [1, 13, -40]] as [x, y, r] (`${x}${y}`)}
        <ellipse cx={u * x} cy={u * y} rx={u * 3.2} ry={u * 1.4} transform="rotate({r} {u * x} {u * y})" fill="#58b072" stroke={I} stroke-width={u * 0.3} />
      {/each}
    </pattern>
  {:else}
    <!-- The database's blue (the sea colour of the theme), in riveted plates. -->
    <pattern id="dw-{id}" width={u * 20} height={u * 14} patternUnits="userSpaceOnUse">
      <rect width={u * 20} height={u * 14} fill="var(--info)" />
      <path d={U('M0 0.2 H20 M0.2 0 V14')} stroke={I} stroke-width={u * 0.35} opacity=".35" />
      {#each [[2, 2], [18, 2], [2, 12], [18, 12], [10, 2], [10, 12]] as [x, y] (`${x}${y}`)}
        <circle cx={u * x} cy={u * y} r={u * 0.45} fill="#e8eef3" stroke={I} stroke-width={u * 0.18} />
      {/each}
    </pattern>
  {/if}
{:else if id === 'js'}
  <!-- Beach hut: plank leaves with a Z brace; the latch bar sits on the right leaf and lifts first. -->
  <g transform={part === 'right' ? 'translate(300 0) scale(-1 1)' : undefined}>
    {#each range(5) as i (i)}<rect x={i * 60} y="0" width="60" height={h} fill={i % 2 ? '#c48a45' : '#b07a3f'} stroke={I} stroke-width="3" />{/each}
    <path d="M14 110 H286 V158 H14 Z M14 {h - 158} H286 V{h - 110} H14 Z" fill="#d6a05c" stroke={I} stroke-width="5" stroke-linejoin="round" />
    <path d="M22 {h - 168} L252 158 L286 158 L286 196 L56 {h - 110} L14 {h - 110} Z" fill="#d6a05c" stroke={I} stroke-width="5" stroke-linejoin="round" />
    {#each [[30, 134], [270, 134], [30, h - 134], [270, h - 134]] as [x, y] (`${x}${y}`)}<circle cx={x} cy={y} r="6" fill={I} />{/each}
    <circle cx="270" cy={h * 0.56} r="16" fill="none" stroke={I} stroke-width="6" />
  </g>
  {#if part === 'right'}
    <g class="latch" style="transform-origin: 90px {h * 0.5}px">
      <rect x="-110" y={h * 0.5 - 16} width="200" height="32" rx="4" fill="#e9c46a" stroke={I} stroke-width="5" />
      <circle cx="90" cy={h * 0.5} r="10" fill={I} />
    </g>
    <rect x="-40" y={h * 0.5 - 30} width="26" height="60" rx="4" fill="#9a6634" stroke={I} stroke-width="4" />
  {/if}
{:else if id === 'svelte'}
  <!-- Lighthouse: one round-topped plank door, iron straps from its hinges on the right, a porthole and a ring. -->
  {#each range(8) as i (i)}<rect x={i * 75} y="0" width="75" height={h} fill={i % 2 ? '#a26c37' : '#9a6634'} stroke={I} stroke-width="3" />{/each}
  {#each [0.2, 0.55, 0.85] as f (f)}
    <path d="M600 {h * f - 16} H330 a16 16 0 0 0 0 32 H600 Z" fill="#3a3a40" stroke={I} stroke-width="4" />
    <circle cx="380" cy={h * f} r="5" fill="#9aa0aa" /><circle cx="470" cy={h * f} r="5" fill="#9aa0aa" />
  {/each}
  <circle cx="300" cy={h * 0.4} r="74" fill="#ffe066" stroke={I} stroke-width="10" />
  <path d="M300 {h * 0.4 - 74} V{h * 0.4 + 74} M226 {h * 0.4} H374" stroke={I} stroke-width="8" />
  <circle cx="90" cy={h * 0.6} r="26" fill="none" stroke="#3a3a40" stroke-width="9" /><circle cx="90" cy={h * 0.6 - 26} r="8" fill="#3a3a40" />
{:else if id === 'react'}
  <!-- Windmill barn doors: red boards in a white frame with a white X, hung on rollers from the rail above. -->
  <rect width="300" height={h} fill="#e63946" stroke={I} stroke-width="4" />
  {#each range(5) as i (i)}<path d="M{i * 60 + 30} 0 V{h}" stroke="#b92b37" stroke-width="3" />{/each}
  <rect x="16" y="40" width="268" height={h - 56} fill="none" stroke="#fff" stroke-width="24" />
  <rect x="16" y="40" width="268" height={h - 56} fill="none" stroke={I} stroke-width="3" />
  <path d="M28 52 L272 {h - 28} M272 52 L28 {h - 28}" stroke="#fff" stroke-width="22" />
  <path d="M28 52 L272 {h - 28} M272 52 L28 {h - 28}" stroke={I} stroke-width="2" opacity=".5" />
  {#each [70, 230] as x (x)}<circle cx={x} cy="16" r="16" fill="#3a3a40" stroke={I} stroke-width="4" /><circle cx={x} cy="16" r="5" fill="#9aa0aa" />{/each}
  <rect x={part === 'left' ? 262 : 10} y={h * 0.5 - 40} width="28" height="80" rx="6" fill="#3a3a40" stroke={I} stroke-width="4" />
{:else if id === 'c'}
  <!-- Mine gates: heavy timber with iron bands and a diagonal brace. -->
  <g transform={part === 'right' ? 'translate(300 0) scale(-1 1)' : undefined}>
    {#each range(5) as i (i)}<rect x={i * 60} y="0" width="60" height={h} fill={i % 2 ? '#7a5230' : '#8a5e36'} stroke={I} stroke-width="4" />{/each}
    <path d="M0 {h * 0.25} H300 M0 {h * 0.72} H300" stroke="#3a3a40" stroke-width="30" />
    <path d="M0 {h * 0.25} H300 M0 {h * 0.72} H300" stroke={I} stroke-width="3" opacity=".7" />
    <path d="M30 {h * 0.7} L270 {h * 0.27}" stroke="#a26c37" stroke-width="40" />
    <path d="M30 {h * 0.7} L270 {h * 0.27}" stroke={I} stroke-width="3" opacity=".6" />
    {#each range(5) as i (i)}<circle cx={30 + i * 60} cy={h * 0.25} r="6" fill="#9aa0aa" /><circle cx={30 + i * 60} cy={h * 0.72} r="6" fill="#9aa0aa" />{/each}
  </g>
{:else if id === 'cpp'}
  <!-- Portcullis: an iron grid with spiked feet in front of the dark gateway, its chains running up out of sight. -->
  <rect width="600" height={h} fill="#2a2420" />
  {#each range(9) as i (i)}
    <path d="M{30 + i * 67.5} -400 V{h - 24} l-12 0 l12 24 l12 -24 Z" fill="#55555e" stroke={I} stroke-width="4" stroke-linejoin="round" />
    <path d="M{30 + i * 67.5} -400 V{h - 24}" stroke="#55555e" stroke-width="18" />
    <path d="M{22 + i * 67.5} -400 V{h - 30}" stroke="#7a7a84" stroke-width="3" />
  {/each}
  {#each range(Math.ceil(h / 110) + 4) as j (j)}<rect x="0" y={h - 70 - j * 110} width="600" height="18" fill="#55555e" stroke={I} stroke-width="4" />{/each}
  {#each [60, 540] as x (x)}<path d="M{x} -600 V0" stroke="#3a3a40" stroke-width="12" stroke-dasharray="18 8" /><path d="M{x} -600 V0" stroke={I} stroke-width="2" opacity=".6" />{/each}
{:else if id === 'rust'}
  <!-- Forge doors: riveted iron, a heavy bar, the seam showing the fire. -->
  <g transform={part === 'right' ? 'translate(300 0) scale(-1 1)' : undefined}>
    <rect width="300" height={h} fill="#6b6f78" stroke={I} stroke-width="5" />
    <rect x="28" y="28" width="244" height={h - 56} fill="#5a5e67" stroke={I} stroke-width="4" />
    {#each range(Math.floor((h - 40) / 46)) as j (j)}<circle cx="14" cy={24 + j * 46} r="6" fill="#a8adb6" stroke={I} stroke-width="2" /><circle cx="286" cy={24 + j * 46} r="6" fill="#a8adb6" stroke={I} stroke-width="2" />{/each}
    {#each range(6) as i (i)}<circle cx={14 + i * 54} cy="14" r="6" fill="#a8adb6" stroke={I} stroke-width="2" /><circle cx={14 + i * 54} cy={h - 14} r="6" fill="#a8adb6" stroke={I} stroke-width="2" />{/each}
    <path d="M60 {h * 0.5} H300" stroke="#3a3a40" stroke-width="34" /><path d="M60 {h * 0.5} H300" stroke={I} stroke-width="3" opacity=".6" />
    <rect x="252" y={h * 0.5 - 50} width="30" height="100" rx="6" fill="#3a3a40" stroke={I} stroke-width="4" />
    <path d="M296 0 V{h}" stroke="#ff9f43" stroke-width="5" class="seam" />
  </g>
{:else if id === 'py'}
  <!-- Temple slabs: carved stone, the snake running across both; they grind apart. -->
  <rect width="300" height={h} fill="#b2aa9b" stroke={I} stroke-width="5" />
  <rect x="22" y="22" width="256" height={h - 44} fill="none" stroke="#7d766a" stroke-width="8" />
  {#each range(6) as j (j)}<path d="M{part === 'left' ? 50 : 70} {90 + j * 40} h{120 + (j % 3) * 30}" stroke="#7d766a" stroke-width="6" stroke-linecap="round" />{/each}
  <g transform={part === 'right' ? 'translate(-300 0)' : undefined}>
    <path d="M60 {h * 0.78} C60 {h * 0.6} 200 {h * 0.58} 230 {h * 0.68} C262 {h * 0.8} 340 {h * 0.82} 372 {h * 0.66} C400 {h * 0.52} 470 {h * 0.5} 520 {h * 0.6}" fill="none" stroke={I} stroke-width="40" stroke-linecap="round" />
    <path d="M60 {h * 0.78} C60 {h * 0.6} 200 {h * 0.58} 230 {h * 0.68} C262 {h * 0.8} 340 {h * 0.82} 372 {h * 0.66} C400 {h * 0.52} 470 {h * 0.5} 520 {h * 0.6}" fill="none" stroke="var(--reward)" stroke-width="26" stroke-linecap="round" />
    <circle cx="526" cy={h * 0.6} r="34" fill="var(--reward)" stroke={I} stroke-width="7" /><circle cx="536" cy={h * 0.59} r="7" fill={I} />
  </g>
{:else}
  <!-- Vault: a round steel door, a ring of bolts, the wheel in the middle (it spins first), hinges on the left. -->
  <circle cx="300" cy="300" r="296" fill="#b8c2cc" stroke={I} stroke-width="8" />
  <circle cx="300" cy="300" r="238" fill="#9aa6b2" stroke={I} stroke-width="6" />
  {#each range(16) as i (i)}
    {@const a = (i / 16) * Math.PI * 2}
    <circle cx={300 + Math.cos(a) * 268} cy={300 + Math.sin(a) * 268} r="11" fill="#dfe5ea" stroke={I} stroke-width="3" />
  {/each}
  {#each [180, 420] as y (y)}<rect x="0" y={y - 40} width="40" height="80" rx="8" fill="#5d6f86" stroke={I} stroke-width="5" />{/each}
  <g class="wheel" style="transform-origin: 300px 300px">
    <circle cx="300" cy="300" r="96" fill="none" stroke="#3a3a40" stroke-width="22" />
    <circle cx="300" cy="300" r="96" fill="none" stroke={I} stroke-width="3" opacity=".6" />
    {#each [0, 60, 120] as r (r)}<path d="M204 300 H396" transform="rotate({r} 300 300)" stroke="#3a3a40" stroke-width="18" stroke-linecap="round" />{/each}
    {#each [0, 60, 120, 180, 240, 300] as r (r)}<circle cx="396" cy="300" r="16" transform="rotate({r} 300 300)" fill="#e9c46a" stroke={I} stroke-width="4" />{/each}
    <circle cx="300" cy="300" r="30" fill="#e9c46a" stroke={I} stroke-width="6" />
  </g>
{/if}
