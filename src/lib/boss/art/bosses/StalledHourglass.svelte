<script lang="ts" module>
  // "The Stalled Hourglass" (use-debounce: cancel() clears the timer in a ref, so "pending" never re-renders away). A tall
  // brass-framed hourglass in a bellhop cap, with a face painted on the upper bulb that stays frozen in "one moment,
  // please" even after the sand has gone.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const GLASS = '#dceced';
  const SAND = '#e0b25a';
  const SAND_D = '#b8862e';
  const WOOD = '#8a5a2b';
  const CAP = '#7a2f3a';
  const BRASS = '#cfa03a';

  type Eyes = 'wait' | 'wide' | 'shut' | 'smug';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    left: { d: string; hand: Hand };
    right: { d: string; hand: Hand };
    /** Sand in the lower bulb (0 = empty, 1 = full) and whether a stream falls. */
    sand: number;
    stream: boolean;
    crack?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'wait',
      left: { d: 'M96 112 C78 122 70 140 74 158', hand: [74, 164, 190] },
      right: { d: 'M164 112 C180 104 186 92 182 78', hand: [182, 72, -10] },
      sand: 0,
      stream: false,
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(6 130 222)',
      eyes: 'wide',
      left: { d: 'M96 112 C80 118 74 132 76 146', hand: [76, 152, 190] },
      right: { d: 'M164 112 C184 96 192 70 186 44', hand: [186, 38, 10] },
      sand: 0,
      stream: false,
    },
    attack: {
      tf: 'translate(-12 2) rotate(-8 130 222)',
      eyes: 'wide',
      left: { d: 'M96 112 C74 108 56 102 40 94', hand: [36, 92, 250] },
      right: { d: 'M164 112 C180 124 184 142 178 158', hand: [178, 164, 170] },
      sand: 0,
      stream: false,
    },
    hurt: {
      tf: 'translate(10 2) rotate(11 130 222)',
      eyes: 'shut',
      left: { d: 'M96 112 C80 98 76 80 82 64', hand: [82, 58, -10] },
      right: { d: 'M164 112 C186 116 200 122 208 126', hand: [212, 126, 80] },
      sand: 0.2,
      stream: false,
      crack: true,
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'smug',
      left: { d: 'M96 112 C80 124 76 142 84 156', hand: [86, 160, 160] },
      right: { d: 'M164 112 C184 96 190 60 180 32', hand: [178, 26, -20] },
      sand: 0.7,
      stream: true,
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet mini(x: number, y: number, rot: number, s = 1)}
  <!-- A small spinning hourglass, the thing he throws. -->
  <g transform="translate({x} {y}) rotate({rot}) scale({s})">
    <rect x="-11" y="-17" width="22" height="5" rx="2" fill={WOOD} stroke={INK} stroke-width="2" />
    <rect x="-11" y="12" width="22" height="5" rx="2" fill={WOOD} stroke={INK} stroke-width="2" />
    <path d="M-8 -12 C-8 -3 -1 -2 0 0 C1 2 8 3 8 12 H-8 C-8 3 -1 2 0 0 C1 -2 8 -3 8 -12 Z" fill={GLASS} stroke={INK} stroke-width="2" />
    <path d="M-6 12 C-5 7 5 7 6 12 Z" fill={SAND} />
  </g>
{/snippet}

{#snippet body(p: Pose, f: string)}
  <!-- Legs from the bottom cap, with buttoned spats. -->
  <Hose d="M114 204 C110 212 112 218 108 222" w={8} />
  <Hose d="M146 204 C150 212 148 218 152 222" w={8} />
  <path d="M86 226 C86 214 110 212 114 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M174 226 C174 214 150 212 146 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <!-- The glass: two bulbs meeting at a pinched waist. -->
  <path d="M88 44 C88 96 124 104 126 124 C124 144 88 152 88 198 H172 C172 152 136 144 134 124 C136 104 172 96 172 44 Z" fill={GLASS} stroke={INK} stroke-width="4" stroke-linejoin="round" />
  <path d="M98 52 C100 80 112 92 120 100" fill="none" stroke={W} stroke-width="5" stroke-linecap="round" opacity="0.9" />
  <!-- Sand: a heap in the lower bulb sized by the pose, and a thin stream when it pours. -->
  {#if p.sand > 0}
    {@const h = 10 + p.sand * 40}
    <path d="M{96 - p.sand * 4} 194 C{100 + p.sand * 6} {194 - h} {160 - p.sand * 6} {194 - h} {164 + p.sand * 4} 194 Z" fill={SAND} stroke={SAND_D} stroke-width="2" />
  {/if}
  {#if p.stream}<path d="M130 124 V{190 - p.sand * 40}" stroke={SAND} stroke-width="3" stroke-dasharray="4 3" />{/if}
  {#if p.crack}<path d="M154 150 l-10 10 l6 4 l-12 14 M150 160 l10 6" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />{/if}
  <!-- Brass posts and wooden caps. -->
  <path d="M84 44 V198 M176 44 V198" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d="M84 44 V198 M176 44 V198" stroke={BRASS} stroke-width="4" stroke-linecap="round" />
  <rect x="74" y="190" width="112" height="16" rx="6" fill={WOOD} stroke={INK} stroke-width="3.5" />
  <rect x="74" y="34" width="112" height="16" rx="6" fill={WOOD} stroke={INK} stroke-width="3.5" />
  {#each [96, 130, 164] as x}<circle cx={x} cy="198" r="3" fill={BRASS} stroke={INK} stroke-width="1.2" />{/each}
  <!-- A bellhop cap, tipped in victory. -->
  <g transform={f === 'victory' ? 'rotate(-18 130 30) translate(0 -8)' : ''}>
    <path d="M104 34 V16 C104 6 156 6 156 16 V34 Z" fill={CAP} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M104 24 H156" stroke={BRASS} stroke-width="3" />
    <path d="M100 34 H160" stroke={INK} stroke-width="4" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet face(e: Eyes)}
  <!-- Painted on the upper bulb: eyes rolled aside in polite waiting, a tight little smile. -->
  {#each [112, 148] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 7} 62 l14 10 M{ex - 7} 72 l14 -10" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <ellipse cx={ex} cy="67" rx="10" ry="11" fill={W} stroke={INK} stroke-width="2.4" />
      {#if e === 'wait'}
        <circle cx={ex + 4} cy="62" r="4.2" fill={INK} />
        <path d="M{ex - 10} 64 Q{ex} 56 {ex + 10} 64" fill="none" stroke={INK} stroke-width="2.4" />
      {:else if e === 'smug'}
        <path d="M{ex - 10} 64 Q{ex} 54 {ex + 10} 64 V66 H{ex - 10} Z" fill={CAP} stroke={INK} stroke-width="1.8" />
        <circle cx={ex - 2} cy="70" r="3.6" fill={INK} />
      {:else}
        <circle cx={ex} cy="67" r="5" fill={INK} />
      {/if}
    {/if}
  {/each}
  {#if e === 'wide'}
    <ellipse cx="130" cy="88" rx="7" ry="6" fill={INK} />
  {:else}
    <path d="M118 86 Q130 {e === 'smug' ? 96 : 92} 142 86" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
  {/if}
{/snippet}

<svg class="hourglass" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="70" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="70" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} w={8} inner={CAP} />
      <Hose d={pose.right.d} w={8} inner={CAP} />
      {@render body(pose, frame)}
      {@render face(pose.eyes)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.4} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
      {#if frame === 'attack-windup'}
        {@render mini(188, 22, 20)}
      {:else if frame === 'attack'}
        {@render mini(44, 56, -50, 1.1)}
        <path d="M44 52 q-8 -6 -16 -2 M46 104 q-10 4 -18 0" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- On his side, both bulbs empty, sand spilled in a little dune; shrunk to stay in the sprite box. -->
    <path d="M40 224 C60 206 90 206 110 224 Z" fill={SAND} stroke={SAND_D} stroke-width="2" />
    <g transform="translate(150 200) rotate(-90) scale(0.68) translate(-130 -200)">
      {@render body({ ...POSES.hurt, sand: 0 }, 'defeated')}
      {@render face('shut')}
    </g>
    <path d="M206 158 l6 -10 l6 10 l-10 -6 h8 Z M222 140 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .hourglass {
    display: block;
    flex: none;
  }
</style>
