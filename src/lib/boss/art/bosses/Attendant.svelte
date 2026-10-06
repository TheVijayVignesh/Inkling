<script lang="ts" module>
  // "The Cloakroom Attendant" (json11: an absent key is answered with an empty hanger). A round, apologetic coat-check gent with a wobbling bowler hat and a ticket-punch for a nose.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const VEST = '#7a2f3a';
  const SLEEVE = '#efe4c6';
  const FACE = '#f3dcc0';
  const HAT = '#2b2b33';
  const STEEL = '#aab3bb';
  const WIRE = '#6b7279';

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
  <circle cx="130" cy="52" r="30" fill={FACE} stroke={INK} stroke-width="3.5" />

  {#each [118, 142] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 40 l10 8 M{ex - 5} 48 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="44" r="6" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1} cy="44" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 39 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <!-- Apologetic brows, slanting up toward the middle. -->
  <path d="M110 32 L124 28 M150 32 L136 28" stroke={INK} stroke-width="3" stroke-linecap="round" />
  <!-- The nose is a ticket punch: steel jaws, a round hole, two little handles. -->
  <rect x="120" y="52" width="22" height="12" rx="2" fill={STEEL} stroke={INK} stroke-width="2.5" />
  <circle cx="131" cy="58" r="3" fill={INK} /><path d="M120 64 l-5 10 M142 64 l5 10" stroke={INK} stroke-width="3" stroke-linecap="round" />
  <path d="M116 78 q14 6 28 0" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
  <!-- The bowler wobbles on his head, tilted a little differently each frame. -->
  <g transform="rotate({f === 'hurt' ? 24 : f === 'attack' ? -12 : f === 'victory' ? 4 : 10} 130 28)">
    <path d="M104 28 C104 0 156 0 156 28 Z" fill={HAT} stroke={INK} stroke-width="3.5" />
    <rect x="98" y="26" width="64" height="7" rx="3.5" fill={HAT} stroke={INK} stroke-width="3" />
    <path d="M108 22 H152" stroke="#8a8a96" stroke-width="2" />
  </g>
{/snippet}

{#snippet body(bend: boolean)}
  <!-- A big round waistcoat, short legs. -->
  <path d="M110 190 L106 220 M150 190 L154 220" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d="M92 224 h28 M140 224 h28" stroke={INK} stroke-width="10" stroke-linecap="round" />
  <ellipse cx="130" cy="140" rx={bend ? 48 : 52} ry="56" fill={VEST} stroke={INK} stroke-width="3.5" />
  <path d="M130 90 V196" stroke={INK} stroke-width="2" />
  {#each [110, 134, 158, 182] as y}<circle cx="120" cy={y} r="3" fill="#d9a845" stroke={INK} stroke-width="1.2" />{/each}
  <path d="M96 118 C100 106 110 98 122 96" fill="none" stroke="#a9505c" stroke-width="4" stroke-linecap="round" />
  <path d="M146 130 l14 0 l0 16 l-14 0 Z" fill="#f3e2c0" stroke={INK} stroke-width="1.8" /><circle cx="153" cy="138" r="3" fill="none" stroke={INK} stroke-width="1.2" />
{/snippet}

{#snippet hanger(x: number, y: number, rot: number)}
  <!-- An empty wire coat hanger. -->
  <g transform="translate({x} {y}) rotate({rot})" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 0 C0 -8 8 -10 8 -16 C8 -22 -2 -22 -2 -16" />
    <path d="M0 0 L-24 14 H24 Z" />
  </g>
{/snippet}

{#snippet prop(f: string, h: Hand)}
  {#if f === 'defeated'}
    {@render hanger(60, 196, 100)}
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    {@render hanger(h[0] + 2, h[1] - 14, -10)}
  {/if}
{/snippet}

<svg class="attendant" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
    <!-- Sat down hard on the floor, bowler over his eyes, the empty hanger beside him. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .attendant {
    display: block;
    flex: none;
  }
</style>
