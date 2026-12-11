<script lang="ts" module>
  // "The Early Herald" (jotai: an atom's onMount updates during the first subscription, and a later subscriber never
  // hears it). A lanky, eldritch town crier with a brass horn growing out of his face like a beak, a tricorn hat, a
  // bell-shaped tabard and three sleepy eyes stacked on his brow. He blows the news once, the instant the first ear is
  // cupped.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const SKIN = '#e3e0c4';
  const TABARD = '#3f5a7a';
  const TABARD_D = '#2c4260';
  const TRIM = '#cfa03a';
  const BRASS = '#d9a845';
  const BRASS_D = '#9a7426';
  const HAT = '#2b2b3a';

  type Eyes = 'sleepy' | 'wide' | 'shut' | 'blissful';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    /** Head tilt (degrees) around the neck. */
    head: number;
    eyes: Eyes;
    horn: 'level' | 'up' | 'blast' | 'crumpled';
    left: { d: string; hand: Hand };
    right: { d: string; hand: Hand };
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      head: 0,
      eyes: 'sleepy',
      horn: 'level',
      left: { d: 'M112 98 C96 116 90 136 94 154', hand: [94, 160, 190] },
      right: { d: 'M148 98 C166 114 172 134 168 152', hand: [168, 158, 170] },
    },
    'attack-windup': {
      tf: 'translate(8 0) rotate(6 130 222)',
      head: 16,
      eyes: 'wide',
      horn: 'up',
      left: { d: 'M112 98 C92 92 80 80 76 64', hand: [76, 58, 10] },
      right: { d: 'M148 98 C170 92 182 78 184 60', hand: [184, 54, 0] },
    },
    attack: {
      tf: 'translate(-4 2) rotate(-6 130 222)',
      head: -8,
      eyes: 'wide',
      horn: 'blast',
      left: { d: 'M112 98 C96 92 84 84 72 76', hand: [70, 74, 240] },
      right: { d: 'M148 98 C170 108 180 124 178 142', hand: [178, 148, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(10 130 222)',
      head: 18,
      eyes: 'shut',
      horn: 'crumpled',
      left: { d: 'M112 98 C96 84 92 66 98 50', hand: [98, 44, -10] },
      right: { d: 'M148 98 C172 100 188 106 198 110', hand: [202, 110, 80] },
    },
    victory: {
      tf: 'translate(0 -4)',
      head: 24,
      eyes: 'blissful',
      horn: 'up',
      left: { d: 'M112 98 C100 84 98 64 104 48', hand: [104, 42, 0] },
      right: { d: 'M148 98 C166 110 170 128 164 144', hand: [164, 150, 160] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet horn(kind: Pose['horn'])}
  <!-- The brass horn grows out of his face and points left, at the challenger. -->
  {#if kind === 'crumpled'}
    <path d="M110 58 L96 54 L100 64 L86 60 L90 70 L76 66" fill="none" stroke={INK} stroke-width="11" stroke-linejoin="round" stroke-linecap="round" />
    <path d="M110 58 L96 54 L100 64 L86 60 L90 70 L76 66" fill="none" stroke={BRASS} stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />
    <ellipse cx="72" cy="66" rx="6" ry="9" fill={BRASS_D} stroke={INK} stroke-width="2.5" />
  {:else}
    {@const tip = kind === 'up' ? 'rotate(28 110 60)' : ''}
    <g transform={tip}>
      <path d="M110 54 L74 52 C62 40 52 38 46 42 L46 78 C52 82 62 80 74 68 L110 66 Z" fill={BRASS} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
      <ellipse cx="46" cy="60" rx="7" ry="18" fill={BRASS_D} stroke={INK} stroke-width="3" />
      <ellipse cx="46" cy="60" rx="3" ry="11" fill={INK} />
      <path d="M100 56 V64 M86 55 V65" stroke={BRASS_D} stroke-width="2.4" />
      <path d="M78 56 C70 48 60 46 54 48" fill="none" stroke={W} stroke-width="2.5" stroke-linecap="round" opacity="0.8" />
      {#if kind === 'blast'}
        {#each [0, 1, 2] as i}<path d="M{36 - i * 10} {40 - i * 6} q-10 20 0 40" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />{/each}
      {/if}
    </g>
  {/if}
{/snippet}

{#snippet head(p: Pose)}
  <g transform="rotate({p.head} 130 86)">
    <!-- A long, pale head with three stacked eyes on the brow. -->
    <path d="M110 40 C108 16 152 14 152 40 L150 80 C148 92 114 92 112 80 Z" fill={SKIN} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    {#each [[134, 30, 5.5], [136, 46, 7], [134, 64, 5.5]] as [ex, ey, r]}
      {#if p.eyes === 'shut' || p.eyes === 'blissful'}
        <path d="M{ex - r} {ey} q{r} {p.eyes === 'blissful' ? -6 : 6} {r * 2} 0" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
      {:else}
        <circle cx={ex} cy={ey} r={r} fill={W} stroke={INK} stroke-width="2" />
        <circle cx={ex - 1.5} cy={ey} r={p.eyes === 'wide' ? r * 0.55 : r * 0.42} fill={INK} />
        {#if p.eyes === 'sleepy'}<path d="M{ex - r} {ey - 1} h{r * 2}" stroke={INK} stroke-width="2.4" /><path d="M{ex - r} {ey - 1} a{r} {r} 0 0 1 {r * 2} 0 Z" fill={SKIN} stroke={INK} stroke-width="1.6" />{/if}
      {/if}
    {/each}
    {@render horn(p.horn)}
    <!-- A tricorn hat with a brass cockade. -->
    <path d="M92 32 C102 4 158 4 168 32 C150 22 110 22 92 32 Z" fill={HAT} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M106 24 C112 -8 148 -8 154 24 Z" fill={HAT} stroke={INK} stroke-width="3" />
    <circle cx="152" cy="14" r="6" fill={TRIM} stroke={INK} stroke-width="2" />
  </g>
{/snippet}

{#snippet body()}
  <Hose d="M118 192 C114 204 118 214 112 222" w={7} />
  <Hose d="M142 192 C146 204 142 214 148 222" w={7} />
  <path d="M90 226 C90 216 112 214 116 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M170 226 C170 216 148 214 144 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <!-- The bell-shaped tabard with a scalloped hem, gold trim and a bell badge. -->
  <path d="M114 90 L146 90 C158 120 168 160 176 194 Q166 204 156 194 Q146 204 136 194 Q126 204 116 194 Q106 204 96 194 Q86 204 84 194 C92 160 102 120 114 90 Z" fill={TABARD} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M130 92 V194" stroke={TABARD_D} stroke-width="5" />
  <path d="M88 186 Q130 176 172 186" fill="none" stroke={TRIM} stroke-width="4" />
  <path d="M120 122 q10 -14 20 0 v8 h-20 Z" fill={TRIM} stroke={INK} stroke-width="2.2" stroke-linejoin="round" /><circle cx="130" cy="134" r="2.4" fill={INK} />
  <path d="M112 92 Q130 102 148 92" fill="none" stroke={CREAM} stroke-width="5" stroke-linecap="round" />
  <path d="M112 92 Q130 102 148 92" fill="none" stroke={INK} stroke-width="1.6" />
{/snippet}

<svg class="herald" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="66" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="66" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.left.d} w={7} inner={TABARD} />
      <Hose d={pose.right.d} w={7} inner={TABARD} />
      {@render body()}
      {@render head(pose)}
      <Glove x={pose.left.hand[0]} y={pose.left.hand[1]} rot={pose.left.hand[2]} s={1.3} />
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.3} />
      {#if frame === 'idle' || frame === 'attack-windup'}
        <!-- His rolled proclamation, the news he will read only once. -->
        {@const h = pose.left.hand}
        <g transform="translate({h[0] - 4} {h[1] + 10}) rotate(-20)">
          <rect x="-6" y="-4" width="12" height="34" rx="5" fill="#f3e2c0" stroke={INK} stroke-width="2.4" />
          <ellipse cx="0" cy="-4" rx="6" ry="3" fill="#e2cfa0" stroke={INK} stroke-width="2" />
          <path d="M-6 14 h12" stroke="#8c3a34" stroke-width="3" />
        </g>
      {/if}
      {#if frame === 'victory'}
        {#each [0, 1, 2] as i}<path d="M{40 - i * 10} {-6 - i * 8} q-14 6 -10 22" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />{/each}
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- Flat on his back, horn wilted on the cobbles; shrunk and turned to stay inside the sprite box. -->
    <g transform="translate(150 206) rotate(-82) scale(0.66) translate(-130 -206)">
      {@render body()}
      {@render head({ ...POSES.hurt, head: 0 })}
    </g>
    <path d="M210 150 l6 -10 l6 10 l-10 -6 h8 Z M226 132 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .herald {
    display: block;
    flex: none;
  }
</style>
