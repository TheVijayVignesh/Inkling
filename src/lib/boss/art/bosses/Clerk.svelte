<script lang="ts" module>
  // "The Keyhole Clerk" (Graphile Worker #611: an id past 2^31 no longer fits the narrow cast and the lock stays
  // held). Impossibly tall and thin: a brass plate for a head with a keyhole where the face should be and two eyes
  // glinting inside it, a green eyeshade, a long grey clerk's coat with sleeve garters, stilt legs, and an enormous
  // key numbered 3,000,000,000 that fits no gate here. Officious.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const COAT = '#4a5a52';
  const COAT_DK = '#34413b';
  const BRASS = '#b8862b';
  const BRASS_LT = '#d9a845';
  const SHADE = '#2f7d5b';
  const TAG = '#e8d39b';
  const RED = '#a4161a';

  type Eyes = 'glint' | 'wide' | 'shut' | 'smug';
  type Key = [gx: number, gy: number, tx: number, ty: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    left: { d: string; hand: [number, number, number] };
    right: { d: string; hand: [number, number, number] };
    key?: Key;
    bend?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'glint',
      key: [156, 74, 40, 170],
      left: { d: 'M116 82 C100 100 94 120 98 140', hand: [98, 146, 190] },
      right: { d: 'M144 82 C160 80 164 76 160 72', hand: [158, 70, 120] },
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(5 130 222)',
      eyes: 'wide',
      key: [176, 30, 250, -20],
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
      key: [196, 90, 228, 196],
      left: { d: 'M116 82 C96 70 90 52 96 36', hand: [96, 30, -10] },
      right: { d: 'M144 82 C170 84 186 88 194 90', hand: [196, 90, 80] },
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'smug',
      key: [174, 46, 180, -26],
      left: { d: 'M116 82 C100 100 98 118 108 132', hand: [110, 136, 160] },
      right: { d: 'M144 82 C164 74 172 60 174 48', hand: [174, 44, 0] },
    },
  };
  const pose = $derived(POSES[frame]);

  const keyGeom = (k: Key) => {
    const a = Math.atan2(k[3] - k[1], k[2] - k[0]);
    return { deg: (a * 180) / Math.PI, len: Math.hypot(k[2] - k[0], k[3] - k[1]) };
  };
</script>

{#snippet bigKey(k: Key)}
  {@const g = keyGeom(k)}
  <!-- Drawn along +x from the grip: the bow (with its number tag) behind the hand, a long shaft, chunky teeth. -->
  <g transform="translate({k[0]} {k[1]}) rotate({g.deg})">
    <rect x="0" y="-5" width={g.len} height="10" fill={BRASS} stroke={INK} stroke-width="2.5" />
    <path d="M{g.len - 26} 5 v12 h8 v-6 h6 v8 h8 v-14" fill={BRASS} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    <circle cx="-14" cy="0" r="16" fill={BRASS} stroke={INK} stroke-width="3" />
    <circle cx="-14" cy="0" r="7" fill="none" stroke={INK} stroke-width="2.5" />
    <path d="M6 -2 H{g.len - 6}" stroke={BRASS_LT} stroke-width="2" />
  </g>
  <path d="M{k[0]} {k[1]} C{k[0] + 6} {k[1] + 12} {k[0] + 2} {k[1] + 18} {k[0] + 8} {k[1] + 24}" fill="none" stroke={INK} stroke-width="1.5" />
  <g transform="translate({k[0] + 8} {k[1] + 24}) rotate(-8)">
    <rect x="-17" y="0" width="34" height="14" rx="2" fill={TAG} stroke={INK} stroke-width="1.8" />
    <text x="0" y="10" text-anchor="middle" font-size="6.5" font-family="IBM Plex Mono, monospace" font-weight="700" fill={INK}>3,000,000,000</text>
  </g>
{/snippet}

{#snippet head(e: Eyes)}
  <!-- Brass plate head with the keyhole face; a green eyeshade. -->
  <ellipse cx="130" cy="38" rx="20" ry="32" fill={BRASS} stroke={INK} stroke-width="3.5" />
  <ellipse cx="124" cy="34" rx="5" ry="20" fill={BRASS_LT} opacity="0.6" />
  <path d="M120 30 a10 10 0 1 1 20 0 c0 6 -3 9 -4 12 L140 62 H120 L124 42 c-1 -3 -4 -6 -4 -12 Z" fill={INK} />
  {#if e === 'shut'}
    <path d="M124 30 h4 M132 30 h4" stroke={TAG} stroke-width="2" stroke-linecap="round" />
  {:else}
    <circle cx="126" cy="30" r={e === 'wide' ? 3.5 : 2.6} fill={W} />
    <circle cx="134" cy="30" r={e === 'wide' ? 3.5 : 2.6} fill={W} />
    {#if e === 'smug'}<path d="M121 27 h18" stroke={INK} stroke-width="3" />{/if}
  {/if}
  <path d="M106 18 C114 4 146 4 154 18 L158 22 C140 16 120 16 102 22 Z" fill={SHADE} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
{/snippet}

{#snippet body(bend: boolean)}
  <!-- Stilt legs, then the long coat with a tie, sleeve garters on the arms. -->
  <path d="M120 196 L116 222 M140 196 L144 222" stroke={INK} stroke-width="6" stroke-linecap="round" />
  <path d="M104 224 h16 M140 224 h16" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d={bend ? 'M114 70 L146 70 C156 110 140 150 156 200 L108 200 C120 150 104 110 114 70 Z' : 'M114 70 L146 70 L152 200 L108 200 Z'} fill={COAT} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M130 70 L130 200" stroke={COAT_DK} stroke-width="2.5" />
  <path d="M122 70 L130 92 L138 70" fill={W} stroke={INK} stroke-width="2" />
  <path d="M130 76 L126 100 L130 106 L134 100 Z" fill={RED} stroke={INK} stroke-width="1.5" />
  {#each [118, 140, 162, 184] as y}<circle cx="134" cy={y} r="2" fill={BRASS} />{/each}
  <rect x="112" y="150" width="14" height="10" fill={COAT_DK} stroke={INK} stroke-width="1.5" />
{/snippet}

<svg class="clerk" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="70" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="70" ry="8" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      {#if pose.key && frame === 'idle'}{@render bigKey(pose.key)}{/if}
      <Hose d={pose.left.d} w={8} inner={COAT} />
      <Hose d={pose.right.d} w={8} inner={COAT} />
      {@render body(!!pose.bend)}
      {@render head(pose.eyes)}
      {#if pose.key && frame !== 'idle'}{@render bigKey(pose.key)}{/if}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.4} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
    </g>
  {:else if frame === 'defeated'}
    <!-- Folded over like a bent nail; the key dropped flat on the floor. -->
    {@render bigKey([60, 214, 220, 214])}
    <path d="M118 222 L120 150 C120 120 150 112 170 130 L180 150" fill="none" stroke={INK} stroke-width="26" stroke-linejoin="round" stroke-linecap="round" />
    <path d="M118 222 L120 150 C120 120 150 112 170 130 L180 150" fill="none" stroke={COAT} stroke-width="20" stroke-linejoin="round" stroke-linecap="round" />
    <g transform="translate(66 170) rotate(160 130 38)">{@render head('shut')}</g>
    <path d="M104 224 h18" stroke={INK} stroke-width="8" stroke-linecap="round" />
  {/if}
</svg>

<style>
  .clerk {
    display: block;
    flex: none;
  }
</style>
