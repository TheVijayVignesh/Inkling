<script lang="ts" module>
  // "The Stork Archivist" (inih: a note after the first error is swallowed unfiled). A tall bendy stork-legged clerk, pince-nez, a pen-nib beak, a scroll for a tail; she hurls red-inked rubber stamps.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const FEATHER = '#e9e4d6';
  const VEST = '#4b5a6e';
  const SLEEVE = '#4b5a6e';
  const NIB = '#9aa3ad';
  const PAPER = '#f3ead2';
  const RED = '#b3261e';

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
  <path d="M110 30 C112 14 124 8 132 12 C140 6 150 18 146 30" fill={FEATHER} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  <circle cx="128" cy="44" r="21" fill={FEATHER} stroke={INK} stroke-width="3.5" />
  <!-- The pen-nib beak, split down the middle. -->
  <path d="M146 38 L188 50 L146 56 Z" fill={NIB} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  <path d="M150 47 L182 50" stroke={INK} stroke-width="1.8" />
  <circle cx="150" cy="47" r="1.6" fill={INK} />

  {#each [121, 137] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 36 l10 8 M{ex - 5} 44 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="40" r="6" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1} cy="40" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 35 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <!-- Pince-nez: two rims and a bridge, a thread to the ear. -->
  <circle cx="121" cy="40" r="8.5" fill="none" stroke={INK} stroke-width="1.8" /><circle cx="137" cy="40" r="8.5" fill="none" stroke={INK} stroke-width="1.8" />
  <path d="M129 40 h0 M105 36 L112 40" stroke={INK} stroke-width="1.8" />
{/snippet}

{#snippet body(bend: boolean)}
  <!-- Long stork legs, a scroll tail curling behind, a waistcoat. -->
  <path d="M122 150 L120 220 M138 150 L140 220" stroke={INK} stroke-width="5" stroke-linecap="round" />
  <path d="M112 222 h18 M132 222 h18" stroke={INK} stroke-width="6" stroke-linecap="round" />
  <path d="M108 150 C70 150 54 176 74 192 C90 202 108 190 100 178" fill={PAPER} stroke={INK} stroke-width="3" stroke-linecap="round" />
  <path d="M76 168 h20 M78 178 h18" stroke={INK} stroke-width="1.6" />
  <path d={bend ? 'M112 70 L148 70 C158 100 144 124 154 152 L106 152 C116 124 100 100 112 70 Z' : 'M112 70 L148 70 L154 152 L106 152 Z'} fill={VEST} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M130 70 V152" stroke={INK} stroke-width="2" />
  {#each [92, 108, 124, 140] as y}<circle cx="136" cy={y} r="2" fill={W} stroke={INK} stroke-width="1" />{/each}
{/snippet}

{#snippet prop(f: string, h: Hand)}
  {#if f === 'defeated'}
    <path d="M30 214 h150" stroke={INK} stroke-width="14" stroke-linecap="round" />
    <path d="M30 214 h150" stroke={PAPER} stroke-width="9" stroke-linecap="round" />
  {:else if f !== 'idle' && f !== 'hurt'}
    <!-- A rubber stamp with a wet red face, held up by the knob. -->
    <g transform="translate({h[0]} {h[1]}) rotate({h[2] > 90 ? 0 : -20})">
      <rect x="-5" y="-30" width="10" height="16" rx="3" fill="#8a5a2b" stroke={INK} stroke-width="2.2" />
      <rect x="-14" y="-16" width="28" height="8" rx="1" fill="#8a5a2b" stroke={INK} stroke-width="2.2" />
      <rect x="-12" y="-8" width="24" height="5" fill={RED} stroke={INK} stroke-width="1.5" />
    </g>
  {/if}
{/snippet}

<svg class="archivist" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
    <!-- Folded over on her stilt legs, the scroll unrolled across the floor. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .archivist {
    display: block;
    flex: none;
  }
</style>
