<script lang="ts" module>
  // "The Teetering Porter" (svelte-sonner #194: the heights list drifts out of step with the toasts and crashes). A
  // hotel porter whose torso is a stack of four mismatched hatboxes that keep sliding out of line, eyes peering out
  // of the boxes, a pillbox cap on top, telescoping brass-ringed arms and skinny striped legs. Frantic, overloaded.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const MAROON = '#7b1e3a';
  const BRASS = '#c79a3a';
  const TAPE = '#f2c230';
  const MAW = '#2a0d14';
  // Boxes from the bottom up: [width, height, fill, stripe].
  const BOXES: [number, number, string, string][] = [
    [100, 34, '#f1d27a', '#d8b456'],
    [80, 30, '#e8a0a8', '#cf7f89'],
    [92, 34, '#9ad1c3', '#73b3a3'],
    [70, 28, '#b7a6d9', '#9584bd'],
  ];

  type Eyes = 'peek' | 'wide' | 'shut' | 'smug';
  interface Pose {
    tf: string;
    dx: [number, number, number, number];
    eyes: Eyes;
    cap: string;
    left: { d: string; hand: [number, number, number] };
    right: { d: string; hand: [number, number, number] };
    tape?: boolean;
    dust?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      dx: [0, 8, -8, 6],
      eyes: 'peek',
      cap: '',
      left: { d: 'M90 150 C70 154 62 170 66 186', hand: [66, 192, 190] },
      right: { d: 'M176 150 C196 156 202 172 196 188', hand: [196, 194, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(6 130 222)',
      dx: [0, 12, -2, 14],
      eyes: 'wide',
      cap: 'rotate(12 140 60)',
      tape: true,
      left: { d: 'M90 150 C70 140 64 120 70 102', hand: [70, 96, -10] },
      right: { d: 'M176 150 C204 136 222 110 226 82', hand: [226, 76, 10] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-8 130 222)',
      dx: [0, -6, -18, -10],
      eyes: 'wide',
      cap: 'rotate(-16 140 60)',
      left: { d: 'M90 150 C66 140 44 128 22 126', hand: [18, 126, 250] },
      right: { d: 'M176 150 C198 162 204 180 196 196', hand: [196, 202, 170] },
    },
    hurt: {
      tf: 'translate(8 2) rotate(5 130 222)',
      dx: [0, 40, -14, 20],
      eyes: 'shut',
      cap: 'translate(20 -16) rotate(36 140 60)',
      dust: true,
      left: { d: 'M90 150 C68 136 60 116 66 98', hand: [66, 92, -10] },
      right: { d: 'M176 150 C204 150 222 136 230 118', hand: [232, 112, 30] },
    },
    victory: {
      tf: 'translate(0 -4)',
      dx: [0, 0, 0, 0],
      eyes: 'smug',
      cap: 'rotate(-10 140 60) translate(0 -6)',
      left: { d: 'M90 150 C72 132 74 108 92 92', hand: [96, 88, 50] },
      right: { d: 'M176 150 C198 158 204 176 196 192', hand: [196, 198, 170] },
    },
  };
  const pose = $derived(POSES[frame]);

  /** Box geometry from the bottom up: left x, top y, width, height. */
  const stack = (dx: number[]) => {
    let y = 204;
    return BOXES.map(([w, h, fill, stripe], i) => {
      y -= h;
      return { x: 130 + dx[i] - w / 2, y, w, h, fill, stripe };
    });
  };
</script>

{#snippet hatbox(b: { x: number; y: number; w: number; h: number; fill: string; stripe: string })}
  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="5" fill={b.fill} stroke={INK} stroke-width="3" />
  {#each [0.25, 0.5, 0.75] as t}<path d="M{b.x + b.w * t} {b.y + 7} V{b.y + b.h}" stroke={b.stripe} stroke-width="5" />{/each}
  <rect x={b.x - 4} y={b.y - 2} width={b.w + 8} height="9" rx="4" fill={b.fill} stroke={INK} stroke-width="3" />
{/snippet}

{#snippet eye(x: number, y: number, r: number, kind: Eyes)}
  {#if kind === 'shut'}
    <path d="M{x - r} {y} h{r * 2}" stroke={INK} stroke-width="3" stroke-linecap="round" />
  {:else}
    <circle cx={x} cy={y} r={r + 2.5} fill={INK} />
    <circle cx={x} cy={y} r={r} fill={W} />
    <circle cx={x - r * 0.35} cy={y} r={kind === 'wide' ? r * 0.55 : r * 0.38} fill={INK} />
    {#if kind === 'smug'}<path d="M{x - r - 2} {y - 2} h{r * 2 + 4}" stroke={INK} stroke-width="3" />{/if}
  {/if}
{/snippet}

{#snippet torso(p: Pose)}
  {@const bs = stack(p.dx)}
  {#each bs as b}{@render hatbox(b)}{/each}
  <!-- Eyes peering out of the boxes; a mouth where one lid gapes. -->
  {@render eye(bs[3].x + 22, bs[3].y + 16, 7, p.eyes)}
  {@render eye(bs[3].x + 46, bs[3].y + 16, 7, p.eyes)}
  {@render eye(bs[1].x + 18, bs[1].y + 17, 5, p.eyes)}
  {@render eye(bs[0].x + 80, bs[0].y + 18, 4.5, p.eyes)}
  <path d="M{bs[2].x + 14} {bs[2].y + 12} Q{bs[2].x + 46} {bs[2].y + (p.eyes === 'smug' ? 26 : 30)} {bs[2].x + 78} {bs[2].y + 12} Z" fill={MAW} stroke={INK} stroke-width="2.5" />
  <path d="M{bs[2].x + 22} {bs[2].y + 14} l4 6 l4 -5 l4 6 l4 -5 l4 6 l4 -5 l4 6 l4 -5 l4 6 l4 -5 l4 5" fill="none" stroke={W} stroke-width="2" />
  <g transform={p.cap}>
    <!-- Pillbox cap with a brass band and a chin strap. -->
    <rect x={bs[3].x + 12} y={bs[3].y - 22} width="46" height="20" rx="3" fill={MAROON} stroke={INK} stroke-width="3" />
    <rect x={bs[3].x + 12} y={bs[3].y - 10} width="46" height="5" fill={BRASS} stroke={INK} stroke-width="1.5" />
    <circle cx={bs[3].x + 35} cy={bs[3].y - 24} r="4" fill={BRASS} stroke={INK} stroke-width="1.5" />
  </g>
{/snippet}

{#snippet coil(x: number, y: number)}
  <circle cx={x} cy={y} r="13" fill={TAPE} stroke={INK} stroke-width="2.5" />
  <path d="M{x} {y} m-6 0 a6 6 0 1 1 6 6" fill="none" stroke={INK} stroke-width="1.8" />
{/snippet}

<svg class="porter" viewBox="-4 6 264 236" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="84" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="84" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d="M114 204 L110 222" w={8} inner={MAROON} />
      <Hose d="M146 204 L150 222" w={8} inner={MAROON} />
      <path d="M96 224 h18 M146 224 h18" stroke={INK} stroke-width="9" stroke-linecap="round" />
      <Hose d={pose.left.d} w={9} inner={MAROON} />
      <Hose d={pose.right.d} w={9} inner={MAROON} />
      {@render torso(pose)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.5} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.5} />
      {#if pose.tape}{@render coil(230, 62)}{/if}
    </g>
    {#if pose.dust}
      <circle cx="210" cy="140" r="6" fill="#efe4c6" stroke={INK} stroke-width="2" />
      <circle cx="222" cy="130" r="4" fill="#efe4c6" stroke={INK} stroke-width="2" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- The stack has come down: boxes strewn and dented, the cap rolled off, one eye still peeking. -->
    {@render hatbox({ x: 40, y: 190, w: 100, h: 34, fill: BOXES[0][2], stripe: BOXES[0][3] })}
    <g transform="rotate(-20 190 210)">{@render hatbox({ x: 150, y: 192, w: 80, h: 30, fill: BOXES[1][2], stripe: BOXES[1][3] })}</g>
    <g transform="rotate(84 100 160)">{@render hatbox({ x: 70, y: 150, w: 92, h: 34, fill: BOXES[2][2], stripe: BOXES[2][3] })}</g>
    <g transform="rotate(14 200 170)">{@render hatbox({ x: 170, y: 150, w: 70, h: 28, fill: BOXES[3][2], stripe: BOXES[3][3] })}</g>
    {@render eye(196, 166, 6, 'shut')}
    {@render eye(64, 208, 5, 'peek')}
    <rect x="-6" y="204" width="46" height="20" rx="3" fill={MAROON} stroke={INK} stroke-width="3" transform="rotate(-30 16 214)" />
    <Hose d="M136 216 C150 220 160 226 176 224" w={7} inner={MAROON} />
  {/if}
</svg>

<style>
  .porter {
    display: block;
    flex: none;
    overflow: visible;
  }
</style>
