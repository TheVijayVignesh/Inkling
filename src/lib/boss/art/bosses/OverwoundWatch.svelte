<script lang="ts" module>
  // "The Overwound Watch" (humantime: an exact one-second carry skips the checked addition, and Duration::new panics at
  // u64::MAX). A fat gold hunter-case pocket watch: the dial is his face, two clock hands make his moustache, the crown
  // is his hat and the chain is his tail. At exactly one full second he crams the extra tick in himself, and the spring
  // bursts.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const GOLD = '#d9a845';
  const GOLD_D = '#a07a28';
  const DIAL = '#f6efd8';
  const TEAL = '#2f6f6a';
  const STEEL = '#8a9499';

  type Eyes = 'tick' | 'wide' | 'shut' | 'wink';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    left: { d: string; hand: Hand };
    right: { d: string; hand: Hand };
    /** Moustache hands' angles (degrees from 12 o'clock). */
    hour: number;
    minute: number;
    crack?: boolean;
    /** The open lid behind him (degrees of swing). */
    lid: number;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'tick',
      left: { d: 'M74 124 C58 136 54 154 60 170', hand: [60, 176, 190] },
      right: { d: 'M186 124 C202 136 206 154 200 170', hand: [200, 176, 170] },
      hour: 240,
      minute: 120,
      lid: 0,
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(5 130 222)',
      eyes: 'wide',
      left: { d: 'M74 124 C60 128 54 140 56 152', hand: [56, 158, 190] },
      right: { d: 'M186 124 C206 110 214 88 208 64', hand: [208, 58, 10] },
      hour: 210,
      minute: 150,
      lid: 10,
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 222)',
      eyes: 'wide',
      left: { d: 'M74 124 C58 118 46 110 36 100', hand: [32, 98, 250] },
      right: { d: 'M186 124 C200 138 204 156 198 172', hand: [198, 178, 170] },
      hour: 270,
      minute: 90,
      lid: 20,
    },
    hurt: {
      tf: 'translate(10 2) rotate(10 130 222)',
      eyes: 'shut',
      left: { d: 'M74 124 C58 110 56 92 62 76', hand: [62, 70, -10] },
      right: { d: 'M186 124 C206 126 220 130 230 134', hand: [234, 134, 80] },
      hour: 200,
      minute: 330,
      crack: true,
      lid: -10,
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'wink',
      left: { d: 'M74 124 C58 136 56 154 64 168', hand: [66, 172, 160] },
      right: { d: 'M186 124 C204 110 208 88 200 68', hand: [198, 62, -20] },
      hour: 250,
      minute: 110,
      lid: -30,
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet spring(x: number, y: number, rot: number, s = 1)}
  <!-- A coiled mainspring, the thing he throws. -->
  <g transform="translate({x} {y}) rotate({rot}) scale({s})">
    <path d="M0 0 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0 a14 14 0 1 1 28 0" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <path d="M0 0 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0 a14 14 0 1 1 28 0" fill="none" stroke={STEEL} stroke-width="2.4" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet body(p: Pose)}
  <!-- Legs and spats. -->
  <Hose d="M112 190 C108 204 112 214 106 222" w={8} />
  <Hose d="M148 190 C152 204 148 214 154 222" w={8} />
  <path d="M84 226 C84 214 108 212 112 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M176 226 C176 214 152 212 148 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <!-- The hunter-case lid, swung open behind him on its hinge. -->
  <g transform="rotate({p.lid} 72 124)">
    <ellipse cx="48" cy="118" rx="26" ry="60" fill={GOLD_D} stroke={INK} stroke-width="3.5" />
    <ellipse cx="48" cy="118" rx="16" ry="44" fill="none" stroke={GOLD} stroke-width="3" />
  </g>
  <!-- The chain tail, curling to the floor. -->
  <path d="M176 156 C214 170 222 196 204 214" fill="none" stroke={INK} stroke-width="6" stroke-dasharray="7 4" stroke-linecap="round" />
  <path d="M176 156 C214 170 222 196 204 214" fill="none" stroke={GOLD} stroke-width="3" stroke-dasharray="7 4" stroke-linecap="round" />
  <circle cx="202" cy="216" r="6" fill="none" stroke={INK} stroke-width="3" />
  <!-- The case and the dial. -->
  <circle cx="130" cy="124" r="66" fill={GOLD} stroke={INK} stroke-width="4" />
  <circle cx="130" cy="124" r="58" fill="none" stroke={GOLD_D} stroke-width="4" />
  <circle cx="130" cy="124" r="52" fill={DIAL} stroke={INK} stroke-width="3" />
  {#each Array.from({ length: 12 }, (_, i) => i) as k}
    {@const a = (k * Math.PI) / 6}
    <path d="M{130 + 46 * Math.sin(a)} {124 - 46 * Math.cos(a)} L{130 + (k % 3 === 0 ? 38 : 42) * Math.sin(a)} {124 - (k % 3 === 0 ? 38 : 42) * Math.cos(a)}" stroke={INK} stroke-width={k % 3 === 0 ? 3.4 : 2} />
  {/each}
  {#if p.crack}<path d="M150 82 l-8 16 l8 4 l-10 18 M144 100 l12 2 M104 150 l10 -6" fill="none" stroke={INK} stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />{/if}
  <!-- Bow ring and crown on top: his hat. -->
  <rect x="120" y="48" width="20" height="12" rx="3" fill={GOLD} stroke={INK} stroke-width="3" />
  <path d="M116 48 h28 v-10 h-28 Z" fill={GOLD_D} stroke={INK} stroke-width="3" />
  {#each [120, 126, 132, 138] as x}<path d="M{x} 40 v6" stroke={INK} stroke-width="1.6" />{/each}
  <ellipse cx="130" cy="28" rx="18" ry="12" fill="none" stroke={INK} stroke-width="6" />
  <ellipse cx="130" cy="28" rx="18" ry="12" fill="none" stroke={GOLD} stroke-width="3" />
{/snippet}

{#snippet face(p: Pose)}
  {#each [108, 152] as ex, i}
    {#if p.eyes === 'shut' || (p.eyes === 'wink' && i === 1)}
      <path d="M{ex - 8} 108 q8 {p.eyes === 'wink' ? -8 : 8} 16 0" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <ellipse cx={ex} cy="106" rx="9" ry="11" fill={W} stroke={INK} stroke-width="2.4" />
      <circle cx={ex + (p.eyes === 'tick' ? (i === 0 ? 3 : -3) : 0)} cy="108" r={p.eyes === 'wide' ? 5 : 4} fill={INK} />
    {/if}
  {/each}
  <!-- Hour and minute hands from the centre: a twirled moustache. -->
  {#each [[p.hour, 34, 6], [p.minute, 42, 4.5]] as [deg, len, w]}
    <g transform="rotate({deg} 130 130)">
      <path d="M130 130 L130 {130 - len}" stroke={INK} stroke-width={w + 3} stroke-linecap="round" />
      <path d="M130 130 L130 {130 - len}" stroke={TEAL} stroke-width={w} stroke-linecap="round" />
      <circle cx="130" cy={130 - len} r={w * 0.7} fill={TEAL} stroke={INK} stroke-width="1.8" />
    </g>
  {/each}
  <circle cx="130" cy="130" r="6" fill={GOLD_D} stroke={INK} stroke-width="2.4" />
  <path d="M118 156 q12 {p.eyes === 'wink' ? 10 : p.eyes === 'wide' ? -2 : 6} 24 0" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
{/snippet}

<svg class="watch" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="72" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="72" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} w={8} inner={TEAL} />
      <Hose d={pose.right.d} w={8} inner={TEAL} />
      {@render body(pose)}
      {@render face(pose)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.4} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
      {#if frame === 'attack-windup'}
        {@render spring(210, 34, 20, 0.9)}
      {:else if frame === 'attack'}
        {@render spring(30, 58, -40, 0.9)}
        <path d="M40 30 q-10 -4 -18 2 M44 82 q-10 6 -18 2" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
      {:else if frame === 'hurt'}
        {@render spring(214, 56, 0, 0.6)}
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- Flat on his back with the lid open, the spring sprung out and loose cogs around; shrunk to stay in the box. -->
    <g transform="translate(150 206) rotate(-84) scale(0.64) translate(-130 -206)">
      {@render body({ ...POSES.hurt, lid: 40 })}
      {@render face({ ...POSES.hurt })}
    </g>
    {@render spring(64, 204, 0, 0.8)}
    {#each [[36, 214, 7], [226, 212, 6]] as [x, y, r]}
      <circle cx={x} cy={y} r={r} fill={GOLD} stroke={INK} stroke-width="2.4" stroke-dasharray="3 2" /><circle cx={x} cy={y} r={r * 0.35} fill={INK} />
    {/each}
    <path d="M210 150 l6 -10 l6 10 l-10 -6 h8 Z M226 132 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .watch {
    display: block;
    flex: none;
  }
</style>
