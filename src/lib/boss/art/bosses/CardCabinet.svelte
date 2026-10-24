<script lang="ts" module>
  // "The Card Archivist" (TinyDB: a whispered question is handed the shouted answer). A squat, cheerful filing cabinet on stubby legs: drawer-pull eyes, a pencil moustache, a feather duster for a tail; he files answers under cards that forget how loudly they were asked.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CAB = '#6f8a7a';
  const CABD = '#55705f';
  const SLEEVE = '#efe4c6';
  const CARD = '#f6efd8';
  const BRASS = '#cfa03a';
  const FEATHER = '#c9b27a';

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
      left: { d: 'M100 96 C100 100 94 120 98 140', hand: [98, 146, 190] },
      right: { d: 'M160 96 C160 100 166 120 162 140', hand: [162, 146, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(5 130 222)',
      eyes: 'wide',
      left: { d: 'M100 96 C100 92 92 108 94 124', hand: [94, 130, 190] },
      right: { d: 'M160 96 C162 70 172 52 176 34', hand: [176, 30, 10] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 222)',
      eyes: 'wide',
      left: { d: 'M100 96 C92 80 66 76 40 74', hand: [36, 74, 250] },
      right: { d: 'M160 96 C162 100 168 120 162 138', hand: [162, 144, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(10 130 222)',
      eyes: 'shut',
      bend: true,
      left: { d: 'M100 96 C96 70 90 52 96 36', hand: [96, 30, -10] },
      right: { d: 'M160 96 C170 84 186 88 194 90', hand: [196, 90, 80] },
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'smug',
      left: { d: 'M100 96 C100 100 98 118 108 132', hand: [110, 136, 160] },
      right: { d: 'M160 96 C164 74 172 60 174 48', hand: [174, 44, 0] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet head(e: Eyes, f: string)}
  <!-- The top drawer is his face: two brass drawer pulls for eyes and a pencil moustache. -->
  <rect x="84" y="34" width="92" height="42" rx="6" fill={CAB} stroke={INK} stroke-width="3.5" />
  <rect x="92" y="40" width="76" height="30" rx="3" fill="none" stroke={CABD} stroke-width="2.5" />
  {#each [112, 148] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 6} 46 l12 10 M{ex - 6} 56 l12 -10" stroke={INK} stroke-width="2.8" stroke-linecap="round" />
    {:else}
      <path d="M{ex - 9} 46 h18" stroke={BRASS} stroke-width="5" stroke-linecap="round" />
      <path d="M{ex - 9} 46 h18" fill="none" stroke={INK} stroke-width="1.5" />
      <circle cx={ex} cy="53" r={e === 'wide' ? 8 : 7} fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex + 1} cy="53" r={e === 'wide' ? 3.4 : 2.4} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 8} 46 h16" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  <path d="M110 64 C120 60 126 64 130 66 C134 64 140 60 150 64 C142 70 134 68 130 70 C126 68 118 70 110 64 Z" fill={INK} />
{/snippet}

{#snippet body(bend: boolean, f: string)}
  <!-- Stubby legs, a feather duster tail, and two more drawers with card-holder labels. -->
  <path d="M108 192 L104 222 M152 192 L156 222" stroke={INK} stroke-width="10" stroke-linecap="round" />
  <path d="M88 224 h30 M142 224 h30" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d="M170 176 C190 176 200 156 206 140" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
  {#each [[206, 140, -30], [210, 136, 0], [206, 132, 30]] as [x, y, r]}<ellipse cx={x} cy={y - 8} rx="4" ry="12" transform="rotate({r} {x} {y})" fill={FEATHER} stroke={INK} stroke-width="1.8" />{/each}
  <path d={bend ? 'M84 76 H176 C182 110 170 150 178 192 H82 C90 150 78 110 84 76 Z' : 'M84 76 H176 V192 H84 Z'} fill={CAB} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M84 134 H176" stroke={INK} stroke-width="3" />
  {#each [[105, 105], [105, 163]] as [x, y]}
    <rect x="94" y={y - 18} width="72" height="30" rx="3" fill="none" stroke={CABD} stroke-width="2.5" />
    <rect x="116" y={y - 10} width="28" height="12" rx="2" fill={CARD} stroke={INK} stroke-width="1.8" /><path d="M120 {y - 4} h20" stroke={INK} stroke-width="1.4" stroke-dasharray="3 2" />
    <path d="M122 {y + 6} h16" stroke={BRASS} stroke-width="4" stroke-linecap="round" />
  {/each}
  {#if f === 'attack' || f === 'attack-windup'}<rect x="96" y="124" width="68" height="9" rx="2" fill={CARD} stroke={INK} stroke-width="2" /><path d="M104 128 h52" stroke={INK} stroke-width="1.2" />{/if}
{/snippet}

{#snippet prop(f: string, h: Hand, l: Hand)}
  {#if f === 'defeated'}
    {#each [[60, 216, -18], [84, 220, 10], [108, 214, -6], [76, 204, 24]] as [x, y, r]}
      <g transform="translate({x} {y}) rotate({r})"><rect x="-13" y="-8" width="26" height="16" rx="1.5" fill={CARD} stroke={INK} stroke-width="2" /><path d="M-8 -2 h16 M-8 3 h10" stroke={INK} stroke-width="1.2" /></g>
    {/each}
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- An index card held up in the right glove (a loudness ribbon on it in the victory pose). -->
    <g transform="translate({h[0] + 8} {h[1] - 12}) rotate(-10)">
      <rect x="-16" y="-11" width="32" height="22" rx="1.5" fill={CARD} stroke={INK} stroke-width="2.2" />
      <path d="M-11 -4 h22 M-11 1 h22 M-11 6 h14" stroke={INK} stroke-width="1.3" />
      {#if f === 'victory'}<path d="M8 -11 l5 -8 l5 8 Z M10 -11 l-1 14 M16 -11 l1 14" fill="#b3261e" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />{/if}
    </g>
  {/if}
{/snippet}

<svg class="cardfile" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
  .cardfile {
    display: block;
    flex: none;
  }
</style>
