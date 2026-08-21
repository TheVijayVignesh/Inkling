<script lang="ts" module>
  // "The Short-Fuse Metronome" (pg-boss #672: the retry delay is added to the backoff instead of multiplied by it, so
  // retries come back too soon). A round boxer with a wooden metronome for a head and its pendulum for a nose, ticking
  // too fast; coiled-spring arms in red boxing gloves; shoes shaped like clock bells; a belt with a clock buckle.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const WOOD = '#8a5a2b';
  const WOOD_DK = '#5e3a18';
  const BRASS = '#cfa03a';
  const GLOVE = '#c0392b';
  const FACE = '#f3e2c0';
  const BODY = '#7b3f2a';
  const SHORTS = '#2b4a7a';
  const MAW = '#2a0d14';

  type P = [number, number];
  type Eyes = 'glare' | 'wide' | 'shut' | 'smug';
  interface Pose {
    tf: string;
    swing: number;
    eyes: Eyes;
    arms: { from: P; to: P; loops: number; rot: number }[];
    lines?: boolean;
    bent?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      swing: -8,
      eyes: 'glare',
      arms: [
        { from: [86, 120], to: [64, 92], loops: 5, rot: -20 },
        { from: [174, 120], to: [190, 90], loops: 5, rot: 20 },
      ],
    },
    'attack-windup': {
      tf: 'translate(8 0) rotate(5 130 222)',
      swing: -32,
      eyes: 'wide',
      arms: [
        { from: [86, 120], to: [70, 96], loops: 5, rot: -20 },
        { from: [174, 120], to: [196, 132], loops: 7, rot: 90 },
      ],
    },
    attack: {
      tf: 'translate(-14 2) rotate(-6 130 222)',
      swing: 32,
      eyes: 'wide',
      lines: true,
      arms: [
        { from: [86, 120], to: [10, 112], loops: 6, rot: -90 },
        { from: [174, 120], to: [194, 140], loops: 5, rot: 120 },
      ],
    },
    hurt: {
      tf: 'translate(10 4) rotate(9 130 222)',
      swing: 50,
      eyes: 'shut',
      bent: true,
      arms: [
        { from: [86, 120], to: [52, 74], loops: 4, rot: -40 },
        { from: [174, 120], to: [214, 82], loops: 4, rot: 40 },
      ],
    },
    victory: {
      tf: 'translate(0 -4)',
      swing: 0,
      eyes: 'smug',
      lines: true,
      arms: [
        { from: [86, 120], to: [66, 52], loops: 6, rot: -10 },
        { from: [174, 120], to: [194, 52], loops: 6, rot: 10 },
      ],
    },
  };
  const pose = $derived(POSES[frame]);

  /** A coiled spring from a to b: a zigzag of `loops` turns across the line. */
  function spring(a: P, b: P, loops: number, amp = 9) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const pts: string[] = [`M${a[0]} ${a[1]}`];
    const n = loops * 2;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const s = i % 2 ? amp : -amp;
      pts.push(`L${(a[0] + dx * t + nx * s).toFixed(1)} ${(a[1] + dy * t + ny * s).toFixed(1)}`);
    }
    pts.push(`L${b[0]} ${b[1]}`);
    return pts.join(' ');
  }
</script>

{#snippet boxingGlove(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2.5" stroke-linejoin="round">
    <rect x="-9" y="6" width="18" height="9" rx="2" fill={W} />
    <path d="M-12 7 C-18 -10 -10 -22 2 -22 C14 -22 18 -10 12 7 Z" fill={GLOVE} />
    <path d="M-12 -2 C-20 -4 -20 -14 -12 -14" fill={GLOVE} />
    <path d="M-4 -16 C2 -18 8 -14 8 -8" fill="none" stroke="#e8705f" stroke-width="2.5" />
  </g>
{/snippet}

{#snippet head(p: Pose)}
  <!-- Metronome case with a cream face plate; the pendulum is the nose and swings from the brow. -->
  <path d="M100 96 L114 14 L146 14 L160 96 Z" fill={WOOD} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M108 96 L120 22 L140 22 L152 96 Z" fill={FACE} stroke={INK} stroke-width="2" />
  <path d="M110 10 h40 v6 h-40 Z" fill={WOOD_DK} stroke={INK} stroke-width="2" />
  {#each [118, 142] as ex}
    {#if p.eyes === 'shut'}
      <path d="M{ex - 6} 40 l12 4 M{ex - 6} 46 l12 -4" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="42" r="6" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1.5} cy="42" r={p.eyes === 'wide' ? 3.2 : 2.2} fill={INK} />
      {#if p.eyes === 'glare' || p.eyes === 'smug'}<path d="M{ex - 8} {ex < 130 ? 35 : 37} L{ex + 8} {ex < 130 ? 37 : 35}" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <!-- Gritted teeth. -->
  <rect x="116" y="74" width="28" height="12" rx="2" fill={W} stroke={INK} stroke-width="2" />
  <path d="M123 74 V86 M130 74 V86 M137 74 V86 M116 80 H144" stroke={INK} stroke-width="1.5" />
  <g transform="rotate({p.swing} 130 48)">
    <path d={p.bent ? 'M130 48 L130 58 L138 66' : 'M130 48 V70'} fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
    <path d={p.bent ? 'M134 62 l10 4 l-4 8 l-10 -4 Z' : 'M124 60 h12 l-2 8 h-8 Z'} fill={BRASS} stroke={INK} stroke-width="2" stroke-linejoin="round" />
    <circle cx="130" cy="48" r="3" fill={BRASS} stroke={INK} stroke-width="1.5" />
  </g>
  {#if p.lines}
    <path d="M100 30 l-10 -4 M100 46 l-12 0 M160 30 l10 -4 M160 46 l12 0" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {/if}
{/snippet}

{#snippet torso()}
  <!-- Clock-bell shoes, stout legs, boxing shorts, a barrel body, a belt with a clock buckle. -->
  <path d="M112 196 L108 214 M148 196 L152 214" stroke={INK} stroke-width="10" stroke-linecap="round" />
  {#each [104, 156] as x}
    <path d="M{x - 16} 224 C{x - 16} 206 {x + 16} 206 {x + 16} 224 Z" fill={BRASS} stroke={INK} stroke-width="2.5" />
    <circle cx={x} cy="206" r="3" fill={BRASS} stroke={INK} stroke-width="1.5" />
  {/each}
  <path d="M92 168 L168 168 L172 200 L134 200 L130 186 L126 200 L88 200 Z" fill={SHORTS} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  <path d="M92 196 h34 M134 196 h36" stroke={W} stroke-width="3" />
  <ellipse cx="130" cy="132" rx="52" ry="46" fill={BODY} stroke={INK} stroke-width="3.5" />
  <path d="M96 112 C100 104 110 98 120 96" fill="none" stroke="#a65a3c" stroke-width="4" stroke-linecap="round" />
  <rect x="80" y="156" width="100" height="14" rx="4" fill={BRASS} stroke={INK} stroke-width="2.5" />
  <circle cx="130" cy="163" r="12" fill={W} stroke={INK} stroke-width="2.5" />
  <path d="M130 163 V156 M130 163 l5 3" stroke={INK} stroke-width="2" stroke-linecap="round" />
{/snippet}

<svg class="metronome" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="84" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="84" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      {@render torso()}
      {#each pose.arms as a}<Hose d={spring(a.from, a.to, a.loops)} w={5} inner={BRASS} />{/each}
      {@render head(pose)}
      {#each pose.arms as a}{@render boxingGlove(a.to[0], a.to[1], a.rot)}{/each}
    </g>
  {:else if frame === 'defeated'}
    <!-- Down for the count: tipped on its back, springs uncoiled and limp, the pendulum snapped off. -->
    <g transform="rotate(-80 130 200) translate(0 10)">{@render torso()}</g>
    <g transform="translate(70 140) rotate(-80 130 54)">
      <path d="M100 96 L114 14 L146 14 L160 96 Z" fill={WOOD} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
      <path d="M108 96 L120 22 L140 22 L152 96 Z" fill={FACE} stroke={INK} stroke-width="2" />
      <path d="M112 38 l12 8 m0 -8 l-12 8 M136 38 l12 8 m0 -8 l-12 8" stroke={INK} stroke-width="2.5" />
    </g>
    <path d="M150 214 C170 210 190 218 210 212 C224 208 236 214 244 210" fill="none" stroke={INK} stroke-width="4" />
    {@render boxingGlove(244, 210, 100)}
    <path d="M30 210 h22" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
    <path d="M52 204 h12 l-2 8 h-8 Z" fill={BRASS} stroke={INK} stroke-width="2" />
  {/if}
</svg>

<style>
  .metronome {
    display: block;
    flex: none;
  }
</style>
