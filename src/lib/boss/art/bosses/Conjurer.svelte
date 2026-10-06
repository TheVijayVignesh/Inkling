<script lang="ts" module>
  // "The Trunk Conjurer" (variant: assigning the trunk to itself empties it first). A conjurer with a stretchy top hat and a shifting-shape assistant on his shoulder; the trunk holds one prop at a time.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const COAT = '#2f4a6b';
  const SLEEVE = '#2f4a6b';
  const HAT = '#232323';
  const FACE = '#f1e1c4';
  const IMP = '#8a5fb0';
  const TRUNK = '#9a6b34';
  const BRASS = '#cfa03a';

  type Eyes = 'glint' | 'wide' | 'shut' | 'smug';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    left: { d: string; hand: Hand };
    right: { d: string; hand: Hand };
    bend?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'glint',
      left: { d: 'M116 82 C100 100 94 120 98 140', hand: [98, 146, 190] },
      right: { d: 'M144 82 C160 100 166 120 162 140', hand: [162, 146, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(5 130 222)',
      eyes: 'wide',
      left: { d: 'M116 82 C100 92 92 108 94 124', hand: [94, 130, 190] },
      right: { d: 'M144 82 C162 70 172 52 176 34', hand: [176, 30, 10] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 222)',
      eyes: 'wide',
      left: { d: 'M116 82 C92 80 66 76 40 74', hand: [36, 74, 250] },
      right: { d: 'M144 82 C162 100 168 120 162 138', hand: [162, 144, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(10 130 222)',
      eyes: 'shut',
      bend: true,
      left: { d: 'M116 82 C96 70 90 52 96 36', hand: [96, 30, -10] },
      right: { d: 'M144 82 C170 84 186 88 194 90', hand: [196, 90, 80] },
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'smug',
      left: { d: 'M116 82 C100 100 98 118 108 132', hand: [110, 136, 160] },
      right: { d: 'M144 82 C164 74 172 60 174 48', hand: [174, 44, 0] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet head(e: Eyes, f: string)}
  <circle cx="130" cy="48" r="19" fill={FACE} stroke={INK} stroke-width="3.5" />

  {#each [123, 137] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 42 l10 8 M{ex - 5} 50 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="46" r="5.5" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1} cy="46" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 41.5 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <path d="M120 58 q10 {e === 'smug' ? 8 : 3} 20 0" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
  <path d="M120 54 q-8 -2 -12 4 M140 54 q8 -2 12 4" fill="none" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
  <!-- A stretchy top hat: tall and wavy, as if pulled upward. -->
  <path d="M112 34 C104 14 122 6 116 -6 C112 -16 118 -22 124 -26 L138 -26 C146 -20 148 -14 144 -6 C140 6 158 14 150 34 Z" fill={HAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M113 22 H149" stroke="#7a3fa0" stroke-width="6" />
  <ellipse cx="131" cy="34" rx="29" ry="6.5" fill={HAT} stroke={INK} stroke-width="3.5" />
  <!-- The assistant on his shoulder: a small shape-shifting blob, mid-change. -->
  <g transform="translate(96 70)">
    <path d="M-14 8 C-18 -8 -2 -18 6 -10 C16 -14 20 2 12 8 C10 16 -8 16 -14 8 Z" fill={IMP} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    <circle cx="-4" cy="-2" r="3.2" fill={W} stroke={INK} stroke-width="1.4" /><circle cx="6" cy="-2" r="3.2" fill={W} stroke={INK} stroke-width="1.4" />
    <circle cx="-3.5" cy="-2" r="1.3" fill={INK} /><circle cx="6.5" cy="-2" r="1.3" fill={INK} />
    <path d="M-16 -4 l-6 -6 M12 -10 l4 -8" stroke={INK} stroke-width="2" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet body(bend: boolean)}
  <path d="M122 190 L120 222 M138 190 L140 222" stroke={INK} stroke-width="6" stroke-linecap="round" />
  <path d="M108 224 h20 M134 224 h20" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d={bend ? 'M112 70 L148 70 C158 100 148 130 158 190 L102 190 C112 130 102 100 112 70 Z' : 'M112 70 L148 70 L158 190 L102 190 Z'} fill={COAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M130 70 V190" stroke={INK} stroke-width="2" />
  <path d="M122 70 L130 88 L138 70 Z" fill={W} stroke={INK} stroke-width="2" />
  <path d="M130 88 l-8 7 l8 4 l8 -4 Z" fill="#7a3fa0" stroke={INK} stroke-width="1.5" />
  {#each [112, 134, 156] as y}<circle cx="136" cy={y} r="2.4" fill={BRASS} />{/each}
{/snippet}

{#snippet trunk(x: number, y: number, rot: number, open: boolean)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="3" stroke-linejoin="round">
    <rect x="-24" y="-12" width="48" height="26" rx="3" fill={TRUNK} />
    <path d={open ? 'M-24 -12 L-18 -34 H18 L24 -12 Z' : 'M-24 -12 C-24 -26 24 -26 24 -12 Z'} fill={TRUNK} />
    <path d="M-24 -2 H24 M-12 -12 V14 M12 -12 V14" fill="none" stroke={INK} stroke-width="2" />
    <rect x="-5" y="-6" width="10" height="9" fill={BRASS} />
  </g>
{/snippet}

{#snippet prop(f: string, h: Hand)}
  {#if f === 'defeated'}
    {@render trunk(70, 206, 0, true)}
    <path d="M52 168 q-6 -8 2 -14 q8 -6 10 4 q6 -8 14 -2 q6 8 -4 12 q-2 8 -12 4" fill="#e6dcc6" stroke={INK} stroke-width="2" stroke-linejoin="round" />
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    {@render trunk(h[0] + 8, h[1] - 14, f === 'attack' ? -14 : 8, false)}
  {/if}
{/snippet}

<svg class="conjurer" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="70" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="70" ry="8" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} w={8} inner={SLEEVE} />
      <Hose d={pose.right.d} w={8} inner={SLEEVE} />
      {@render body(!!pose.bend)}
      {@render head(pose.eyes, frame)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.4} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
      {@render prop(frame, pose.right.hand)}
    </g>
  {:else if frame === 'defeated'}
    <!-- Collapsed beside his trunk, the lid open and empty, a puff of dust. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .conjurer {
    display: block;
    flex: none;
  }
</style>
