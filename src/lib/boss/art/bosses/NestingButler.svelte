<script lang="ts" module>
  // "The Nesting Butler" (cachetools: a wrapping cache copies the inner one by reference, and clear() empties the wrong cloakroom). A tall nesting-doll doorman who swings open to show a smaller, identical butler inside, each with his own abacus.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const COAT = '#3a3f55';
  const SLEEVE = '#efe4c6';
  const SKIN = '#f3e2c0';
  const BRASS = '#cfa03a';
  const BEAD = '#d9a845';
  const INNER = '#5a6180';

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

{#snippet mini(k: number)}
  <!-- The smaller, identical butler inside: bowler, bow tie and his own little abacus. -->
  <g transform="scale({k})">
    <path d="M-10 -16 q10 -16 20 0 Z" fill={INK} /><rect x="-13" y="-18" width="26" height="4" rx="2" fill={INK} />
    <rect x="-9" y="-14" width="18" height="16" rx="6" fill={SKIN} stroke={INK} stroke-width="2" />
    <circle cx="-3.5" cy="-8" r="2.2" fill={W} stroke={INK} stroke-width="1" /><circle cx="3.5" cy="-8" r="2.2" fill={W} stroke={INK} stroke-width="1" />
    <path d="M-12 2 H12 L14 38 H-14 Z" fill={INNER} stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
    <rect x="-8" y="14" width="16" height="12" rx="1.5" fill="#f3e2c0" stroke={INK} stroke-width="1.6" /><path d="M-7 17 h14 M-7 23 h14" stroke={INK} stroke-width="1" />
    {#each [-4, 0, 4] as x}<circle cx={x} cy="17" r="1.6" fill={BEAD} stroke={INK} stroke-width="0.8" /><circle cx={x + 1} cy="23" r="1.6" fill={BEAD} stroke={INK} stroke-width="0.8" />{/each}
  </g>
{/snippet}

{#snippet head(e: Eyes, f: string)}
  <!-- A tall, stiff-collared head under a bowler hat, with a stern little moustache. -->
  <path d="M104 24 C104 -2 156 -2 156 24 Z" fill={INK} /><rect x="96" y="20" width="68" height="8" rx="4" fill={INK} stroke="#efe4c6" stroke-width="1.5" />
  <rect x="106" y="26" width="48" height="48" rx="18" fill={SKIN} stroke={INK} stroke-width="3.5" />
  {#each [119, 141] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 38 l10 8 M{ex - 5} 46 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="42" r="7.5" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex} cy="42" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 35 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <path d="M114 58 C122 54 128 58 130 60 C132 58 138 54 146 58 C140 64 134 62 130 64 C126 62 120 64 114 58 Z" fill={INK} />
{/snippet}

{#snippet body(bend: boolean, f: string)}
  <!-- A long tailcoat with brass buttons and a tall white collar. In the wind-up and attack the coat swings open to show the smaller butler within. -->
  <path d="M116 190 L112 222 M144 190 L148 222" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d="M96 224 h28 M136 224 h28" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d={bend ? 'M108 72 L152 72 C166 100 146 130 158 192 L102 192 C114 130 94 100 108 72 Z' : 'M108 72 L152 72 L160 192 L100 192 Z'} fill={COAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  {#if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <path d="M122 76 L138 76 L146 190 L114 190 Z" fill="#d8cfb0" stroke={INK} stroke-width="2.4" />
    <g transform="translate(130 112)">{@render mini(1.15)}</g>
    <path d="M122 76 L104 100 L110 190" fill={COAT} stroke={INK} stroke-width="3" stroke-linejoin="round" /><path d="M138 76 L156 100 L150 190" fill={COAT} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  {:else}
    <path d="M130 78 V192" stroke={INK} stroke-width="2.2" />
    {#each [108, 130, 152, 174] as y}<circle cx="122" cy={y} r="2.8" fill={BRASS} stroke={INK} stroke-width="1" /><circle cx="138" cy={y} r="2.8" fill={BRASS} stroke={INK} stroke-width="1" />{/each}
  {/if}
  <path d="M118 74 l12 8 l12 -8 v-8 h-24 Z" fill="#ffffff" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
{/snippet}

{#snippet prop(f: string, h: Hand, l: Hand)}
  {#if f === 'defeated'}
    {#each [[66, 214], [86, 218], [106, 212]] as [x, y]}<circle cx={x} cy={y} r="6" fill={BEAD} stroke={INK} stroke-width="2" />{/each}
    <g transform="translate(150 214) rotate(-12) scale(0.9)">{@render mini(1)}</g>
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- A coat on a hanger, with a smaller coat hung inside it, in the right glove. -->
    <g transform="translate({h[0] + 2} {h[1] - 24})">
      <path d="M0 -12 q0 -8 6 -8" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
      <path d="M-18 4 L0 -10 L18 4 L16 20 H-16 Z" fill={COAT} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M-8 6 L0 -2 L8 6 L7 16 H-7 Z" fill={INNER} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
    </g>
  {/if}
{/snippet}

<svg class="butler" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="70" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="70" ry="8" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} w={8} inner={SLEEVE} />
      <Hose d={pose.right.d} w={8} inner={SLEEVE} />
      {@render body(!!pose.bend, frame)}
      {@render head(pose.eyes, frame)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.4} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
      {@render prop(frame, pose.right.hand, pose.left.hand)}
    </g>
  {:else if frame === 'defeated'}
    <!-- Slumped on the floor, shrunk and turned so every edge stays inside the sprite box. -->
    <g transform="translate(150 206) rotate(-68) scale(0.7) translate(-130 -206)">
      {@render body(true, frame)}
      {@render head('shut', frame)}
    </g>
    <path d="M196 176 l6 -10 l6 10 l-10 -6 h8 Z M214 158 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90], [0, 0, 0])}
  {/if}
</svg>

<style>
  .butler {
    display: block;
    flex: none;
  }
</style>
