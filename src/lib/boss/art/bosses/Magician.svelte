<script lang="ts" module>
  // "The Ribbon Magician" (parson: a rejected trick leaves one key hanging unseen). A lanky stagehand-magician with a sagging top hat, spring gloves and a key ring on his belt; he pulls ribbons of silver keys from the hat.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const COAT = '#3d3556';
  const SLEEVE = '#3d3556';
  const HAT = '#2a2437';
  const FACE = '#f1e1c4';
  const SILVER = '#c9d1d8';
  const BAND = '#a32638';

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
  <circle cx="130" cy="46" r="19" fill={FACE} stroke={INK} stroke-width="3.5" />

  {#each [123, 137] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 40 l10 8 M{ex - 5} 48 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="44" r="5.5" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1} cy="44" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 39.5 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <path d="M118 58 C126 64 136 64 144 58" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  <!-- A sagging top hat: the crown folds over to one side; a red band; a wide brim. -->
  <path d="M110 34 L114 0 C122 -10 142 -10 148 -2 C170 -6 180 14 168 24" fill={HAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
  <path d="M110 34 L114 0 L148 -2 L152 34 Z" fill={HAT} stroke="none" />
  <path d="M112 24 H151" stroke={BAND} stroke-width="7" />
  <ellipse cx="131" cy="34" rx="31" ry="7" fill={HAT} stroke={INK} stroke-width="3.5" />
{/snippet}

{#snippet body(bend: boolean)}
  <!-- Thin legs, a tailcoat, a belt with a ring of keys. -->
  <path d="M122 190 L120 222 M138 190 L140 222" stroke={INK} stroke-width="6" stroke-linecap="round" />
  <path d="M108 224 h20 M134 224 h20" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d={bend ? 'M112 70 L148 70 C158 100 146 130 160 186 L130 172 L100 186 C114 130 100 100 112 70 Z' : 'M112 70 L148 70 L160 186 L130 172 L100 186 Z'} fill={COAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M122 70 L130 90 L138 70 Z" fill={W} stroke={INK} stroke-width="2" />
  <path d="M130 90 l-9 8 l9 4 l9 -4 Z" fill={BAND} stroke={INK} stroke-width="1.5" />
  <rect x="106" y="140" width="48" height="8" fill={INK} /><rect x="125" y="138" width="10" height="12" fill={SILVER} stroke={INK} stroke-width="1.5" />
  <circle cx="148" cy="156" r="7" fill="none" stroke={INK} stroke-width="3" />
  <path d="M146 162 v10 M150 162 v8 M154 160 l8 6" stroke={SILVER} stroke-width="3" stroke-linecap="round" />
{/snippet}

{#snippet prop(f: string, h: Hand)}
  {#if f === 'defeated'}
    <!-- The hat on its side; one key hangs in the air by nothing at all. -->
    <ellipse cx="60" cy="206" rx="9" ry="20" fill={HAT} stroke={INK} stroke-width="3" />
    <rect x="62" y="190" width="26" height="32" fill={HAT} stroke={INK} stroke-width="3" />
    <g transform="translate(176 112) rotate(20)"><circle r="7" fill="none" stroke={SILVER} stroke-width="4" /><circle r="7" fill="none" stroke={INK} stroke-width="1.5" /><path d="M7 0 h18 M20 0 v7 M25 0 v5" stroke={SILVER} stroke-width="3.5" stroke-linecap="round" /></g>
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- A ribbon of silver keys trailing from the raised hand. -->
    <path d="M{h[0]} {h[1]} C{h[0] + 24} {h[1] - 14} {h[0] + 34} {h[1] + 12} {h[0] + 58} {h[1]}" fill="none" stroke={BAND} stroke-width="4" stroke-linecap="round" />
    {#each [20, 36, 52] as dx}
      <g transform="translate({h[0] + dx} {h[1] + (dx === 36 ? 8 : -4)}) rotate(30)"><circle r="4.5" fill="none" stroke={SILVER} stroke-width="3" /><path d="M4 0 h10 M11 0 v4" stroke={SILVER} stroke-width="3" /></g>
    {/each}
  {/if}
{/snippet}

<svg class="magician" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
    <!-- Flat on his back, the hat rolled away, one key hanging in the air above him. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .magician {
    display: block;
    flex: none;
  }
</style>
