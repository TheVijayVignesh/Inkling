<script lang="ts" module>
  // "The Blind-Eye Proofreader" (inipp: a line with a bare equals sign is filed as fine). A tall stooped clerk with a green eyeshade, ink-stained cuffs and a magnifying glass for one eye; he flicks red proof marks.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const COAT = '#5b5a52';
  const SLEEVE = '#5b5a52';
  const SHADE = '#2f7d5b';
  const FACE = '#f1e1c4';
  const RED = '#b3261e';
  const INKBLUE = '#2a3f8f';
  const BRASS = '#b8862b';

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
  <circle cx="136" cy="48" r="20" fill={FACE} stroke={INK} stroke-width="3.5" />
  <!-- A green eyeshade and a magnifying glass worn in place of the right eye. -->
  <path d="M112 38 C118 20 156 20 162 38 C146 32 128 32 112 38 Z" fill={SHADE} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  {#if e === 'shut'}
    <path d="M122 44 l10 8 M122 52 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else}
    <circle cx="127" cy="48" r="5" fill={W} stroke={INK} stroke-width="2" /><circle cx="126" cy="48" r={e === 'wide' ? 3 : 2.2} fill={INK} />
  {/if}
  <circle cx="148" cy="50" r="12" fill="#d8ecf0" fill-opacity="0.75" stroke={BRASS} stroke-width="3.5" /><circle cx="148" cy="50" r="12" fill="none" stroke={INK} stroke-width="1.5" />
  {#if e !== 'shut'}<circle cx="148" cy="50" r={e === 'wide' ? 6 : 4.5} fill={W} stroke={INK} stroke-width="1.8" /><circle cx="147" cy="50" r="2.2" fill={INK} />{/if}
  <path d="M157 59 L168 72" stroke={BRASS} stroke-width="4" stroke-linecap="round" />
  <path d="M126 66 q8 {e === 'smug' ? 6 : 2} 16 0" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
{/snippet}

{#snippet body(bend: boolean)}
  <!-- Stooped: the coat leans forward under the head; stilt legs, a pencil in the pocket. -->
  <path d="M118 196 L114 222 M142 196 L146 222" stroke={INK} stroke-width="7" stroke-linecap="round" />
  <path d="M100 224 h22 M136 224 h22" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d={bend ? 'M116 72 L156 72 C160 110 140 140 156 196 L106 196 C124 140 104 110 116 72 Z' : 'M120 72 L156 72 C166 110 156 150 156 196 L106 196 C112 150 108 110 120 72 Z'} fill={COAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M138 72 V196" stroke={INK} stroke-width="2" />
  <rect x="112" y="120" width="16" height="22" fill="#47463f" stroke={INK} stroke-width="1.8" /><path d="M118 120 v-9 M122 120 v-7" stroke={RED} stroke-width="3" stroke-linecap="round" />
  <path d="M126 74 l12 10 l12 -10" fill={W} stroke={INK} stroke-width="2" />
{/snippet}

{#snippet prop(f: string, h: Hand)}
  <!-- Ink-stained cuffs on both hands. -->
  {#if pose}
    <circle cx={pose.left.hand[0]} cy={pose.left.hand[1] + 8} r="6" fill={INKBLUE} stroke={INK} stroke-width="1.8" /><circle cx={h[0]} cy={h[1] + 8} r="6" fill={INKBLUE} stroke={INK} stroke-width="1.8" />
  {/if}
  {#if f === 'defeated'}
    <circle cx="70" cy="212" r="12" fill="#d8ecf0" fill-opacity="0.75" stroke={BRASS} stroke-width="3.5" /><path d="M64 204 l8 8 l-4 6 M72 212 l8 -2" fill="none" stroke={INK} stroke-width="1.8" /><path d="M82 220 l12 4" stroke={BRASS} stroke-width="4" stroke-linecap="round" />
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- A red proof pencil, flicked. -->
    <g transform="translate({h[0]} {h[1]}) rotate(-30)"><rect x="-3" y="-30" width="6" height="30" fill={RED} stroke={INK} stroke-width="2" /><path d="M-3 -30 l3 -8 l3 8 Z" fill="#f3e2c0" stroke={INK} stroke-width="1.6" stroke-linejoin="round" /></g>
  {/if}
{/snippet}

<svg class="proofreader" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
    <!-- Bent double over his desk edge, the magnifier cracked on the floor. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .proofreader {
    display: block;
    flex: none;
  }
</style>
