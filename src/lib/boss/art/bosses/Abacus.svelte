<script lang="ts" module>
  // "The Bracket Peeler" (tinyexpr: a bracketed negative loses its sign). An abacus clerk: a bead-bobble head on a wire frame, brass sleeve garters, a pencil behind a floppy ear; he flings rows of beads in matched pairs and snaps signs backwards.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const FRAME = '#8a5a2b';
  const BEAD = '#d9a845';
  const VEST = '#41624f';
  const SLEEVE = '#efe4c6';
  const BRASS = '#cfa03a';
  const PENCIL = '#e0b030';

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
  <!-- The head is a little abacus: a wooden frame, three rods of beads, the middle row two big eyeball beads. -->
  <rect x="102" y="12" width="56" height="62" rx="8" fill="#f3e2c0" stroke={INK} stroke-width="3.5" />
  <rect x="102" y="12" width="56" height="62" rx="8" fill="none" stroke={FRAME} stroke-width="3" />
  <path d="M104 26 H156 M104 58 H156" stroke={INK} stroke-width="1.8" />
  {#each [112, 124, 136, 148] as x}<circle cx={x} cy="26" r="5.5" fill={BEAD} stroke={INK} stroke-width="1.8" /><circle cx={x} cy="58" r="5.5" fill={BEAD} stroke={INK} stroke-width="1.8" />{/each}

  {#each [119, 141] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 38 l10 8 M{ex - 5} 46 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="42" r="8" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex - 1} cy="42" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 35 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <path d="M121 64 q9 6 18 0" fill="none" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
  <!-- A floppy ear with a pencil tucked behind it. -->
  <path d="M158 38 C176 34 182 56 170 60 C162 62 158 52 158 46" fill="#f3e2c0" stroke={INK} stroke-width="2.8" stroke-linejoin="round" />
  <path d="M154 22 L184 4" stroke={INK} stroke-width="7" stroke-linecap="round" /><path d="M154 22 L184 4" stroke={PENCIL} stroke-width="3.5" stroke-linecap="round" />
{/snippet}

{#snippet body(bend: boolean)}
  <!-- A waistcoat with brass buttons and a bow tie; brass sleeve garters on both arms. -->
  <path d="M116 190 L112 222 M144 190 L148 222" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d="M96 224 h28 M136 224 h28" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d={bend ? 'M108 72 L152 72 C164 100 144 130 156 190 L104 190 C116 130 96 100 108 72 Z' : 'M108 72 L152 72 L158 190 L102 190 Z'} fill={VEST} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M130 78 V190" stroke={INK} stroke-width="2" />
  {#each [110, 132, 154, 176] as y}<circle cx="124" cy={y} r="2.8" fill={BRASS} stroke={INK} stroke-width="1" />{/each}
  <path d="M118 76 l12 6 l12 -6 v12 l-12 -6 l-12 6 Z" fill="#b3261e" stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
{/snippet}

{#snippet garter(a: [number, number], b: [number, number])}
  <g transform="translate({a[0] + (b[0] - a[0]) * 0.4} {a[1] + (b[1] - a[1]) * 0.4}) rotate({(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI})">
    <rect x="-3" y="-8" width="6" height="16" rx="2" fill={BRASS} stroke={INK} stroke-width="1.8" />
  </g>
{/snippet}

{#snippet prop(f: string, h: Hand)}
  {#if pose}{@render garter([116, 82], [pose.left.hand[0], pose.left.hand[1]])}{@render garter([144, 82], [h[0], h[1]])}{/if}
  {#if f === 'defeated'}
    {#each [[70, 214], [88, 218], [104, 212], [120, 218], [80, 204], [98, 202]] as [x, y]}<circle cx={x} cy={y} r="6" fill={BEAD} stroke={INK} stroke-width="2" />{/each}
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- A matched pair of bead rows on wires, held up. -->
    <g transform="translate({h[0] + 6} {h[1] - 8})">
      <path d="M0 -6 H40 M0 8 H40" stroke={INK} stroke-width="2.4" />
      {#each [6, 16, 26, 36] as x}<circle cx={x} cy="-6" r="4.5" fill={BEAD} stroke={INK} stroke-width="1.6" /><circle cx={x} cy="8" r="4.5" fill={BEAD} stroke={INK} stroke-width="1.6" />{/each}
    </g>
  {/if}
{/snippet}

<svg class="abacus" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
    <!-- Slumped on the floor, his beads spilled in a heap. -->
    <g transform="rotate(-82 130 206) translate(36 14)">
      {@render body(true)}
      {@render head('shut', frame)}
    </g>
    <path d="M200 196 l6 -10 l6 10 l-10 -6 h8 Z M218 176 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    {@render prop('defeated', [214, 214, 90])}
  {/if}
</svg>

<style>
  .abacus {
    display: block;
    flex: none;
  }
</style>
