<svelte:options namespace="svg" />

<script lang="ts">
  // The drawings of the eight doors, in the map's comic style (ink outlines, the board's wood, paper, red and rock).
  // part="pattern": the wall around the doorway (an SVG pattern in screen pixels, u = 1% of the screen height);
  // part="left" / "right": the leaves of a two-leaf door (each 300 wide); part="single": a one-leaf door (600 wide).
  // Leaf drawings are in design units: the doorway is 600 wide and h tall.
  let { id, part, h = 800, u = 8 }: { id: string; part: 'pattern' | 'left' | 'right' | 'single'; h?: number; u?: number } = $props();
  const I = '#111';
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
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
    <pattern id="dw-{id}" width={u * 12} height={u * 30} patternUnits="userSpaceOnUse">
      <rect width={u * 12} height={u * 30} fill="#ffffff" />
      <rect y={u * 20} width={u * 12} height={u * 10} fill="#e63946" />
      <path d="M0 {u * 5} H{u * 12} M0 {u * 10} H{u * 12} M0 {u * 15} H{u * 12} M{u * 6} 0 V{u * 5} M0 {u * 5} V{u * 10} M{u * 6} {u * 10} V{u * 15} M0 {u * 15} V{u * 20}" stroke="#d9d3c4" stroke-width={u * 0.3} />
      <path d="M0 {u * 20} H{u * 12} M0 {u * 30} H{u * 12}" stroke={I} stroke-width={u * 0.4} />
    </pattern>
  {:else if id === 'react'}
    <pattern id="dw-{id}" width={u * 28} height={u * 24} patternUnits="userSpaceOnUse">
      <rect width={u * 28} height={u * 24} fill="#fbf3dc" />
      <path d="M{u * 1} 0 V{u * 24} M0 {u * 1} H{u * 28} M{u * 1} {u * 1} L{u * 14} {u * 24}" stroke="#9a6634" stroke-width={u * 1.6} />
      <path d="M{u * 1} 0 V{u * 24} M0 {u * 1} H{u * 28}" stroke={I} stroke-width={u * 0.3} opacity=".6" />
    </pattern>
  {:else if id === 'c'}
    <pattern id="dw-{id}" width={u * 26} height={u * 20} patternUnits="userSpaceOnUse">
      <rect width={u * 26} height={u * 20} fill="#a79f90" />
      <path
        d="M0 {u * 6} L{u * 7} {u * 4} L{u * 13} {u * 7} L{u * 20} {u * 3} L{u * 26} {u * 6} M{u * 7} {u * 4} L{u * 9} 0 M{u * 13} {u * 7} L{u * 11} {u * 14} L{u * 4} {u * 16} L0 {u * 14} M{u * 11} {u * 14} L{u * 19} {u * 17} L{u * 26} {u * 14} M{u * 19} {u * 17} L{u * 18} {u * 20}"
        fill="none"
        stroke={I}
        stroke-width={u * 0.35}
        opacity=".55"
      />
      <circle cx={u * 21} cy={u * 10} r={u * 1.4} fill="#958d7e" />
    </pattern>
  {:else if id === 'cpp'}
    <pattern id="dw-{id}" width={u * 16} height={u * 12} patternUnits="userSpaceOnUse">
      <rect width={u * 16} height={u * 12} fill="#ece2c8" />
      <path d="M0 {u * 6} H{u * 16} M0 {u * 12} H{u * 16} M{u * 8} 0 V{u * 6} M0 {u * 6} V{u * 12} M{u * 16} {u * 6} V{u * 12}" stroke={I} stroke-width={u * 0.4} opacity=".55" />
    </pattern>
  {:else if id === 'rust'}
    <pattern id="dw-{id}" width={u * 12} height={u * 6} patternUnits="userSpaceOnUse">
      <rect width={u * 12} height={u * 6} fill="#5b4636" />
      <path d="M0 {u * 3} H{u * 12} M0 {u * 6} H{u * 12} M{u * 6} 0 V{u * 3} M0 {u * 3} V{u * 6} M{u * 12} {u * 3} V{u * 6}" stroke="#2e231b" stroke-width={u * 0.5} />
    </pattern>
  {:else if id === 'py'}
    <pattern id="dw-{id}" width={u * 18} height={u * 16} patternUnits="userSpaceOnUse">
      <rect width={u * 18} height={u * 16} fill="#3f8f5a" />
      {#each [[3, 4, 30], [12, 3, -25], [8, 11, 60], [16, 12, 10], [1, 13, -40]] as [x, y, r] (`${x}${y}`)}
        <ellipse cx={u * x} cy={u * y} rx={u * 3.2} ry={u * 1.4} transform="rotate({r} {u * x} {u * y})" fill="#58b072" stroke={I} stroke-width={u * 0.3} />
      {/each}
    </pattern>
  {:else}
    <pattern id="dw-{id}" width={u * 20} height={u * 20} patternUnits="userSpaceOnUse">
      <rect width={u * 20} height={u * 20} fill="#7d93ad" />
      <path d="M0 {u * 0.2} H{u * 20} M{u * 0.2} 0 V{u * 20}" stroke={I} stroke-width={u * 0.4} opacity=".6" />
      {#each [[2, 2], [18, 2], [2, 18], [18, 18], [10, 2], [2, 10]] as [x, y] (`${x}${y}`)}
        <circle cx={u * x} cy={u * y} r={u * 0.5} fill="#c9d3dd" stroke={I} stroke-width={u * 0.2} />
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
