<script lang="ts" module>
  // "The Snuffer" (svelte-sonner #178: an everlasting toast is closed by a timer after an update). A tall candle
  // wraith: a dripping wax pillar on a saucer, hollow eyes weeping wax, a flame for hair, a brass snuffer bell worn as
  // a hat, an alarm clock ticking where its heart should be, and smoke-wisp arms. Always announcing closing time.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const WAX = '#f4ead0';
  const WAX_SH = '#d9c9a0';
  const FLAME = '#ffb703';
  const CORE = '#fff3b0';
  const SMOKE = '#8d8d99';
  const BRASS = '#c9a227';
  const RED = '#a4161a';
  const MAW = '#2a0d14';

  type Eyes = 'hollow' | 'wide' | 'shut' | 'smug';
  interface Pose {
    tf: string;
    flame: number;
    lean: number;
    eyes: Eyes;
    mouth: 'grin' | 'shout' | 'wince' | 'smirk';
    hat: string;
    left: { d: string; hand: [number, number, number] };
    right: { d: string; hand: [number, number, number] };
    clock?: [number, number];
    splash?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      flame: 1,
      lean: 0,
      eyes: 'hollow',
      mouth: 'grin',
      hat: 'rotate(18 150 52)',
      left: { d: 'M106 120 C84 126 72 142 74 160', hand: [74, 166, 190] },
      right: { d: 'M154 120 C176 126 188 142 186 160', hand: [186, 166, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 -2) rotate(5 130 220)',
      flame: 1.5,
      lean: 0,
      eyes: 'wide',
      mouth: 'shout',
      hat: 'rotate(26 150 52)',
      clock: [214, 54],
      left: { d: 'M106 120 C88 112 82 96 88 80', hand: [88, 74, -10] },
      right: { d: 'M154 120 C182 110 200 88 208 64', hand: [210, 60, 10] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 220)',
      flame: 1.3,
      lean: 0,
      eyes: 'wide',
      mouth: 'shout',
      hat: 'rotate(4 150 52)',
      left: { d: 'M106 120 C80 112 56 104 30 100', hand: [26, 100, 250] },
      right: { d: 'M154 120 C178 132 188 150 184 168', hand: [184, 174, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(8 130 220)',
      flame: 0.55,
      lean: 1,
      eyes: 'shut',
      mouth: 'wince',
      hat: 'translate(22 -14) rotate(44 150 52)',
      splash: true,
      left: { d: 'M106 120 C84 108 78 88 84 70', hand: [84, 64, -10] },
      right: { d: 'M154 120 C180 122 198 108 206 92', hand: [208, 86, 30] },
    },
    victory: {
      tf: 'translate(0 -4)',
      flame: 1.7,
      lean: 0,
      eyes: 'smug',
      mouth: 'smirk',
      hat: 'rotate(-14 150 52)',
      left: { d: 'M106 120 C88 104 92 80 112 66', hand: [118, 62, 60] },
      right: { d: 'M154 120 C176 128 186 146 180 162', hand: [180, 168, 170] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet clock(x: number, y: number, s: number)}
  <g transform="translate({x} {y}) scale({s})" stroke={INK} stroke-width="2.2">
    <circle cx="-9" cy="-14" r="6" fill={BRASS} />
    <circle cx="9" cy="-14" r="6" fill={BRASS} />
    <circle r="15" fill={W} />
    <circle r="15" fill="none" stroke={RED} stroke-width="3" />
    <path d="M0 0 V-9 M0 0 L7 4" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet flame(f: number, lean: number)}
  <!-- The flame is its hair: bigger when it gloats, blown flat when it is hit. -->
  <g transform="translate(130 66) rotate({lean * -70}) scale({f})">
    <path d="M0 0 C-14 -6 -14 -26 0 -46 C14 -26 14 -6 0 0 Z" fill={FLAME} stroke={INK} stroke-width={2.5 / f} stroke-linejoin="round" />
    <path d="M0 -4 C-6 -8 -6 -18 0 -28 C6 -18 6 -8 0 -4 Z" fill={CORE} />
  </g>
  <path d="M130 70 V62" stroke={INK} stroke-width="3" />
{/snippet}

{#snippet eyes(kind: Eyes)}
  {#each [[114, 92], [146, 92]] as [x, y]}
    {#if kind === 'shut'}
      <path d="M{x - 8} {y - 3} L{x + 8} {y + 2} M{x - 8} {y + 4} L{x + 8} {y - 1}" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <ellipse cx={x} cy={y} rx="9" ry="11" fill={INK} />
      <circle cx={x - 2} cy={y + 1} r={kind === 'wide' ? 4.5 : 3} fill={FLAME} />
      {#if kind === 'smug'}<path d="M{x - 10} {y - 4} H{x + 10}" stroke={WAX} stroke-width="4" />{/if}
    {/if}
  {/each}
  <!-- Wax tears. -->
  <path d="M112 104 C110 112 114 116 112 124 M148 104 C150 110 146 114 148 120" fill="none" stroke={WAX_SH} stroke-width="4" stroke-linecap="round" />
{/snippet}

{#snippet mouth(kind: Pose['mouth'])}
  {#if kind === 'shout'}
    <ellipse cx="128" cy="116" rx="12" ry="9" fill={MAW} stroke={INK} stroke-width="2.5" />
  {:else if kind === 'wince'}
    <path d="M116 116 L122 112 L128 116 L134 112 L140 116" fill="none" stroke={INK} stroke-width="2.5" />
  {:else}
    <path d="M114 112 Q128 {kind === 'smirk' ? 120 : 124} 144 110 Q128 116 114 112 Z" fill={MAW} stroke={INK} stroke-width="2.2" />
    <path d="M120 114 l2 4 l2 -3 l2 4 l2 -3 l2 4 l2 -4" fill="none" stroke={W} stroke-width="1.5" />
  {/if}
{/snippet}

{#snippet body(p: Pose)}
  <!-- Saucer with a ring handle, the dripping pillar, the clock where the heart is. -->
  <path d="M70 210 C70 202 190 202 190 210 C190 220 70 220 70 210 Z" fill={BRASS} stroke={INK} stroke-width="3" />
  <circle cx="198" cy="206" r="9" fill="none" stroke={INK} stroke-width="7" />
  <circle cx="198" cy="206" r="9" fill="none" stroke={BRASS} stroke-width="3" />
  <path d="M104 206 L104 78 C110 70 118 76 124 72 C130 68 136 74 142 70 C148 72 152 76 156 78 L156 206 Z" fill={WAX} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M104 80 C104 96 110 98 110 110 C110 118 104 118 104 126 M156 80 C156 92 150 96 150 106 C150 116 156 118 156 130 M136 72 C136 84 140 86 140 94 C140 100 136 100 136 104" fill="none" stroke={INK} stroke-width="2.5" />
  <path d="M112 140 V196 M150 150 V200" stroke={WAX_SH} stroke-width="3" />
  {@render eyes(p.eyes)}
  {@render mouth(p.mouth)}
  <!-- The alarm-clock heart behind a little window. -->
  <circle cx="130" cy="156" r="20" fill={MAW} stroke={INK} stroke-width="3" />
  {@render clock(130, 160, 0.9)}
  {@render flame(p.flame, p.lean)}
  <g transform={p.hat}>
    <!-- The brass snuffer bell, worn as a hat, with its long curled handle. -->
    <path d="M136 54 L160 30 L176 52 C170 60 148 62 136 54 Z" fill={BRASS} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M168 40 C184 26 196 30 200 18 C204 8 194 4 190 12" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" />
  </g>
{/snippet}

<svg class="snuffer" viewBox="-4 6 264 236" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="88" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="88" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} inner={SMOKE} w={11} />
      <Hose d={pose.right.d} inner={SMOKE} w={11} />
      {@render body(pose)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.6} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.6} />
      {#if pose.clock}{@render clock(pose.clock[0], pose.clock[1], 1.1)}{/if}
    </g>
    {#if pose.splash}
      <path d="M44 60 c-6 -6 2 -14 6 -6 Z M30 90 c-4 -6 4 -10 6 -4 Z" fill={WAX} stroke={INK} stroke-width="2" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- Melted into a puddle of wax; the clock stopped; the bell lying on top; one curl of smoke. -->
    <path d="M44 220 C40 200 70 196 90 198 C110 186 150 186 170 196 C196 194 222 204 218 220 Z" fill={WAX} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M70 214 C90 208 110 212 130 208 C150 212 170 206 196 212" fill="none" stroke={WAX_SH} stroke-width="3" />
    {@render clock(100, 204, 0.8)}
    <path d="M150 190 L174 170 L190 190 C184 196 160 198 150 190 Z" fill={BRASS} stroke={INK} stroke-width="3" />
    <path d="M130 188 C120 170 140 160 130 142 C122 128 136 118 132 104" fill="none" stroke={SMOKE} stroke-width="5" stroke-linecap="round" />
    <path d="M138 204 L146 210 M146 204 L138 210 M160 206 L168 212 M168 206 L160 212" stroke={INK} stroke-width="2.5" />
  {/if}
</svg>

<style>
  .snuffer {
    display: block;
    flex: none;
    overflow: visible;
  }
</style>
