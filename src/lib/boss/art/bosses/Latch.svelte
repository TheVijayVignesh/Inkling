<script lang="ts" module>
  // "The Late Latch" (Bits UI #2141: a layer appears before its outside-click listener is ready). A pompous doorman:
  // his head is an arched theatre doorway, its door ajar on a dark void where two key-ring eyes hang; a velvet
  // curtain body tied with a gold rope, a bow tie, long gloved arms. Always one beat late.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const CURTAIN = '#8e1b2e';
  const CURTAIN_DK = '#5e1020';
  const GOLD = '#e0b13a';
  const DOOR = '#5a3a22';
  const VOID = '#1a0f22';
  const LIGHT = '#fff1a8';

  type Eyes = 'ring' | 'wide' | 'shut' | 'smug';
  interface Pose {
    tf: string;
    door: number;
    eyes: Eyes;
    left: { d: string; hand: [number, number, number] };
    right: { d: string; hand: [number, number, number] };
    knocker?: [number, number];
    crack?: boolean;
    glow?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      door: 0.55,
      eyes: 'ring',
      left: { d: 'M98 112 C80 122 72 142 76 162', hand: [76, 168, 190] },
      right: { d: 'M162 112 C180 122 188 142 184 162', hand: [184, 168, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 0) rotate(5 130 222)',
      door: 0.8,
      eyes: 'wide',
      knocker: [218, 56],
      left: { d: 'M98 112 C82 104 76 86 82 70', hand: [82, 64, -10] },
      right: { d: 'M162 112 C190 104 206 84 212 62', hand: [214, 58, 10] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 222)',
      door: 0.9,
      eyes: 'wide',
      left: { d: 'M98 112 C74 108 50 102 26 100', hand: [22, 100, 250] },
      right: { d: 'M162 112 C184 126 192 146 186 164', hand: [186, 170, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(8 130 222)',
      door: 0.15,
      eyes: 'shut',
      crack: true,
      left: { d: 'M98 112 C78 100 72 80 78 62', hand: [78, 56, -10] },
      right: { d: 'M162 112 C188 114 206 100 214 84', hand: [216, 78, 30] },
    },
    victory: {
      tf: 'translate(0 -4)',
      door: 1,
      eyes: 'smug',
      glow: true,
      left: { d: 'M98 112 C76 100 62 84 52 64', hand: [50, 58, -30] },
      right: { d: 'M162 112 C184 100 198 84 208 64', hand: [210, 58, 30] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet keyEye(x: number, y: number, kind: Eyes)}
  {#if kind === 'shut'}
    <path d="M{x - 9} {y} h18" stroke={GOLD} stroke-width="3" stroke-linecap="round" />
  {:else}
    <circle cx={x} cy={y} r={kind === 'wide' ? 11 : 9} fill="none" stroke={GOLD} stroke-width="3.5" />
    <!-- Keyhole pupil. -->
    <circle cx={x - 2} cy={y - 2} r="3" fill={LIGHT} />
    <path d="M{x - 4} {y} L{x} {y} L{x + 1} {y + 6} L{x - 5} {y + 6} Z" fill={LIGHT} />
    {#if kind === 'smug'}<path d="M{x - 11} {y - 5} H{x + 11}" stroke={VOID} stroke-width="4" />{/if}
  {/if}
{/snippet}

{#snippet head(p: Pose)}
  <!-- The doorway: gilt arch frame, dark void, the door leaf swinging (0 shut, 1 wide open). -->
  <path d="M88 86 L88 40 C88 2 172 2 172 40 L172 86 Z" fill={GOLD} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M98 86 L98 42 C98 14 162 14 162 42 L162 86 Z" fill={p.glow ? LIGHT : VOID} stroke={INK} stroke-width="2.5" />
  {@render keyEye(116, 50, p.eyes)}
  {@render keyEye(144, 50, p.eyes)}
  {#if p.eyes !== 'shut'}
    <path d="M116 72 Q130 {p.eyes === 'smug' ? 78 : 84} 144 72" fill="none" stroke={GOLD} stroke-width="3" stroke-linecap="round" />
  {/if}
  <!-- Door leaf hinged on the right, swinging out toward us. -->
  <path d="M162 86 L162 42 C162 30 158 22 152 18 L{162 - 64 * (1 - p.door)} {24 + 4 * p.door} L{162 - 64 * (1 - p.door)} {86 + 6 * p.door} Z" fill={DOOR} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  <circle cx={162 - 64 * (1 - p.door) + 8} cy="60" r="3" fill={GOLD} stroke={INK} stroke-width="1.2" />
  {#if p.crack}<path d="M100 12 L110 26 L104 34 L114 44" fill="none" stroke={INK} stroke-width="2.5" />{/if}
{/snippet}

{#snippet body()}
  <!-- Velvet curtain body tied with a gold rope, a bow tie at the neck. -->
  <path d="M96 92 L164 92 C176 140 186 186 196 218 L64 218 C74 186 84 140 96 92 Z" fill={CURTAIN} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M110 96 C106 140 96 190 90 216 M130 96 V216 M150 96 C154 140 164 190 170 216" fill="none" stroke={CURTAIN_DK} stroke-width="3" />
  <path d="M86 150 C110 160 150 160 174 150" fill="none" stroke={GOLD} stroke-width="5" />
  <circle cx="130" cy="158" r="6" fill={GOLD} stroke={INK} stroke-width="2" />
  <path d="M128 164 C124 176 126 186 122 194 M132 164 C136 176 134 186 138 194" fill="none" stroke={GOLD} stroke-width="3" />
  <path d="M130 94 L112 84 L112 104 Z M130 94 L148 84 L148 104 Z" fill={INK} stroke={INK} stroke-width="2" stroke-linejoin="round" />
  <circle cx="130" cy="94" r="5" fill={CURTAIN_DK} stroke={INK} stroke-width="2" />
  <path d="M104 218 h18 M138 218 h18" stroke={INK} stroke-width="8" stroke-linecap="round" />
{/snippet}

{#snippet knocker(x: number, y: number)}
  <circle cx={x} cy={y} r="13" fill="none" stroke={INK} stroke-width="7" />
  <circle cx={x} cy={y} r="13" fill="none" stroke={GOLD} stroke-width="3.5" />
{/snippet}

<svg class="latch" viewBox="-4 6 264 236" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="90" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="90" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} />
      <Hose d={pose.right.d} />
      {@render body()}
      {@render head(pose)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.6} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.6} />
      {#if pose.knocker}{@render knocker(pose.knocker[0], pose.knocker[1])}{/if}
    </g>
    {#if pose.crack}
      <path d="M44 50 l8 -6 M34 80 l9 0" stroke={GOLD} stroke-width="3" stroke-linecap="round" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- The curtain has come down in a heap; the doorway fell flat on its face, door shut at last. -->
    <path d="M54 222 C60 196 90 184 130 184 C170 184 200 196 206 222 Z" fill={CURTAIN} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M90 196 C88 206 86 214 84 220 M130 186 V220 M170 196 C172 206 174 214 176 220" fill="none" stroke={CURTAIN_DK} stroke-width="3" />
    <g transform="translate(150 170) rotate(80) translate(-130 -46)">
      <path d="M88 86 L88 40 C88 2 172 2 172 40 L172 86 Z" fill={GOLD} stroke={INK} stroke-width="3.5" />
      <path d="M98 86 L98 42 C98 14 162 14 162 42 L162 86 Z" fill={DOOR} stroke={INK} stroke-width="2.5" />
    </g>
    <Hose d="M70 214 C50 214 36 218 20 220" />
    <Glove x={16} y={220} rot={250} s={1.5} />
    {@render knocker(220, 214)}
  {/if}
</svg>

<style>
  .latch {
    display: block;
    flex: none;
    overflow: visible;
  }
</style>
