<script lang="ts" module>
  // "The Comment Clerk" (python-dotenv: a pencilled note after a gap is swallowed as the value). A lanky left-luggage clerk: an inkwell for a body, sleeve garters, a paper-tag hat on a string, a rubber stamp for one hand; he gulps a note into the locker as if it were luggage.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const TAG = '#e9d9a8';
  const INKWELL = '#2f3f5c';
  const SLEEVE = '#efe4c6';
  const BRASS = '#cfa03a';
  const PENCIL = '#8a8a8a';
  const STAMP = '#b3261e';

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
  <!-- A long face under a paper-tag hat: the tag's punched hole and its string loop sit on the brim. -->
  <rect x="106" y="30" width="48" height="44" rx="18" fill="#f3e2c0" stroke={INK} stroke-width="3.5" />
  <path d="M100 32 L112 8 H148 L160 32 Z" fill={TAG} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <circle cx="130" cy="20" r="4.5" fill="#ffffff" stroke={INK} stroke-width="2" />
  <path d="M130 15 C124 -4 148 -10 150 4 C152 14 140 14 136 10" fill="none" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
  <path d="M112 25 h22 M112 30 h14" stroke={PENCIL} stroke-width="1.6" stroke-linecap="round" opacity="0.7" />
  {#each [119, 141] as ex}
    {#if e === 'shut'}
      <path d="M{ex - 5} 44 l10 8 M{ex - 5} 52 l10 -8" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy="48" r="7.5" fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex + 1} cy="48" r={e === 'wide' ? 3.2 : 2.3} fill={INK} />
      {#if e === 'smug'}<path d="M{ex - 7} 41 h14" stroke={INK} stroke-width="3" stroke-linecap="round" />{/if}
    {/if}
  {/each}
  {#if f === 'attack' || f === 'attack-windup'}
    <!-- The gulp: a wide open mouth. -->
    <ellipse cx="130" cy="64" rx="9" ry="6" fill={INK} /><ellipse cx="130" cy="67" rx="5" ry="3" fill="#b3261e" />
  {:else}
    <path d="M122 63 q8 6 16 0" fill="none" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
  {/if}
{/snippet}

{#snippet body(bend: boolean, f: string)}
  <!-- An inkwell body: a squat glass bottle with a shoulder, a cork neck and a dark ink line; legs are thin pen strokes. -->
  <path d="M116 190 L112 222 M144 190 L148 222" stroke={INK} stroke-width="8" stroke-linecap="round" />
  <path d="M96 224 h28 M136 224 h28" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d={bend ? 'M118 72 L142 72 C150 82 168 96 160 130 C156 160 160 180 150 190 L110 190 C100 170 106 150 100 130 C92 96 110 82 118 72 Z' : 'M118 72 L142 72 C150 82 166 96 162 130 L160 190 L100 190 L98 130 C94 96 110 82 118 72 Z'} fill={INKWELL} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M106 140 C118 136 140 146 154 140" fill="none" stroke="#efe4c6" stroke-width="2.4" stroke-linecap="round" />
  <path d="M108 96 C106 112 106 126 108 134" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.5" />
  <rect x="118" y="150" width="24" height="30" rx="3" fill={TAG} stroke={INK} stroke-width="2.4" /><path d="M123 160 h14 M123 167 h10" stroke={PENCIL} stroke-width="1.8" stroke-linecap="round" />
{/snippet}

{#snippet garter(a: [number, number], b: [number, number])}
  <g transform="translate({a[0] + (b[0] - a[0]) * 0.4} {a[1] + (b[1] - a[1]) * 0.4}) rotate({(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI})">
    <rect x="-3" y="-8" width="6" height="16" rx="2" fill={BRASS} stroke={INK} stroke-width="1.8" />
  </g>
{/snippet}

{#snippet prop(f: string, h: Hand, l: Hand)}
  {#if pose}{@render garter([116, 82], [l[0], l[1]])}{@render garter([144, 82], [h[0], h[1]])}{/if}
  {#if f === 'defeated'}
    {#each [[70, 214, -20], [92, 218, 15], [112, 210, -8]] as [x, y, r]}
      <g transform="translate({x} {y}) rotate({r})"><path d="M-12 4 L-8 -8 H8 L12 4 Z" fill={TAG} stroke={INK} stroke-width="2" stroke-linejoin="round" /><circle cx="0" cy="-3" r="2" fill="#ffffff" stroke={INK} stroke-width="1.2" /></g>
    {/each}
  {:else if f === 'attack-windup' || f === 'attack' || f === 'victory'}
    <!-- The rubber stamp in the right glove, red pad down. -->
    <g transform="translate({h[0] + 2} {h[1] - 22})">
      <rect x="-5" y="-10" width="10" height="16" rx="3" fill="#8a5a2b" stroke={INK} stroke-width="2" />
      <rect x="-11" y="6" width="22" height="9" rx="2" fill={STAMP} stroke={INK} stroke-width="2" />
    </g>
  {/if}
{/snippet}

<svg class="clerk" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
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
  .clerk {
    display: block;
    flex: none;
  }
</style>
