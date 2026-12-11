<script lang="ts" module>
  // "The Stubborn Switchman" (matchit: the suffix check reads past the segment's end, so a safe route is refused as a
  // conflict). A stocky signal-box keeper built like a semaphore post: one arm a red-and-white signal blade, the other on
  // a switch lever, and a lantern for a head with one suspicious eye behind its glass.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const IRON = '#3a3f45';
  const IRON_L = '#59616a';
  const RED = '#c23b2e';
  const LAMP = '#f6d77a';
  const BRASS = '#cfa03a';
  const WOOD = '#7a5a3a';

  type Eyes = 'suspicious' | 'wide' | 'flicker' | 'smug';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    /** Signal blade angle (degrees, 0 = straight out to the left = stop; positive = raised, negative = lowered). */
    blade: number;
    /** Lever angle (degrees from upright, positive = pulled back to the right). */
    lever: number;
    right: { d: string; hand: Hand };
  }
  const POSES: Record<string, Pose> = {
    idle: { tf: '', eyes: 'suspicious', blade: -40, lever: -10, right: { d: 'M156 104 C172 116 178 130 176 146', hand: [176, 152, 180] } },
    'attack-windup': { tf: 'translate(6 0) rotate(5 130 222)', eyes: 'wide', blade: 50, lever: 30, right: { d: 'M156 104 C174 104 186 112 192 124', hand: [194, 128, 120] } },
    attack: { tf: 'translate(-12 2) rotate(-7 130 222)', eyes: 'wide', blade: 0, lever: -30, right: { d: 'M156 104 C168 122 170 140 164 156', hand: [162, 160, 200] } },
    hurt: { tf: 'translate(10 2) rotate(10 130 222)', eyes: 'flicker', blade: 88, lever: 10, right: { d: 'M156 104 C178 102 194 106 204 112', hand: [208, 112, 80] } },
    victory: { tf: 'translate(0 -4)', eyes: 'smug', blade: 0, lever: -12, right: { d: 'M156 104 C172 118 178 132 176 146', hand: [176, 152, 180] } },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet lamp(x: number, y: number, rot: number, s = 1)}
  <!-- A red signal lamp, the thing he throws. -->
  <g transform="translate({x} {y}) rotate({rot}) scale({s})">
    <path d="M-6 -20 q6 -8 12 0" fill="none" stroke={INK} stroke-width="2.6" />
    <rect x="-12" y="-16" width="24" height="30" rx="5" fill={IRON} stroke={INK} stroke-width="2.6" />
    <circle cx="0" cy="-1" r="8" fill={RED} stroke={INK} stroke-width="2.2" />
    <circle cx="-2.5" cy="-3.5" r="2.5" fill={LAMP} />
  </g>
{/snippet}

{#snippet body(p: Pose)}
  <!-- Boots on a short ballast plinth. -->
  <Hose d="M116 200 C112 210 114 216 110 222" w={8} />
  <Hose d="M144 200 C148 210 146 216 150 222" w={8} />
  <path d="M86 226 C86 212 110 210 114 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M174 226 C174 212 150 210 146 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <!-- The switch lever, planted beside him in a cast frame. -->
  <path d="M176 222 h36 l-6 -14 h-24 Z" fill={IRON} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  <g transform="rotate({p.lever} 194 212)">
    <path d="M194 212 V132" stroke={INK} stroke-width="9" stroke-linecap="round" />
    <path d="M194 212 V132" stroke={IRON_L} stroke-width="5" stroke-linecap="round" />
    <rect x="186" y="122" width="16" height="12" rx="4" fill={RED} stroke={INK} stroke-width="2.5" />
  </g>
  <!-- The post body: an iron lattice mast with a ladder and a brass collar, short and stocky. -->
  <path d="M106 196 L112 92 H148 L154 196 Z" fill={IRON} stroke={INK} stroke-width="4" stroke-linejoin="round" />
  {#each [0, 1, 2, 3, 4] as i}<path d="M{113 - i * 0.6} {104 + i * 20} L{147 + i * 0.6} {116 + i * 20} M{147 + i * 0.6} {104 + i * 20} L{113 - i * 0.6} {116 + i * 20}" stroke={IRON_L} stroke-width="2.2" />{/each}
  <rect x="100" y="186" width="60" height="14" rx="3" fill={WOOD} stroke={INK} stroke-width="3" />
  <rect x="106" y="92" width="48" height="12" rx="3" fill={BRASS} stroke={INK} stroke-width="3" />
  <!-- The signal blade, pivoting at the left shoulder: red with a white stripe, a little counterweight behind. -->
  <g transform="rotate({p.blade} 108 100)">
    <path d="M108 100 L40 92 L40 110 L108 106 Z" fill={RED} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M56 94 L56 108" stroke={W} stroke-width="7" />
    <path d="M56 94 L56 108" stroke={INK} stroke-width="1" opacity="0.4" />
    <circle cx="116" cy="102" r="7" fill={IRON} stroke={INK} stroke-width="2.4" />
  </g>
  <circle cx="108" cy="100" r="5" fill={BRASS} stroke={INK} stroke-width="2.2" />
{/snippet}

{#snippet head(e: Eyes)}
  <!-- A lantern head: chimney cap, carrying ring, four glass panes and one suspicious eye inside. -->
  <path d="M118 12 q12 -14 24 0" fill="none" stroke={INK} stroke-width="3.5" />
  <path d="M112 30 L120 14 H140 L148 30 Z" fill={IRON} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <rect x="108" y="30" width="44" height="50" rx="5" fill={e === 'flicker' ? '#e9e2c0' : LAMP} stroke={INK} stroke-width="4" />
  <path d="M130 30 V80 M108 55 H116 M144 55 H152" stroke={INK} stroke-width="2" opacity="0.6" />
  {#if e === 'flicker'}
    <path d="M116 50 l6 -6 l4 8 l6 -8 l4 8 l6 -6" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  {:else}
    <ellipse cx="130" cy="55" rx="12" ry={e === 'wide' ? 13 : 10} fill={W} stroke={INK} stroke-width="2.6" />
    <circle cx={e === 'suspicious' ? 124 : 130} cy="56" r={e === 'wide' ? 6 : 5} fill={INK} />
    {#if e === 'suspicious' || e === 'smug'}
      <path d="M116 {e === 'smug' ? 50 : 47} L144 {e === 'smug' ? 50 : 52} L144 44 L116 44 Z" fill={IRON} stroke={INK} stroke-width="2" />
    {/if}
  {/if}
  <!-- A thick ink moustache under the lantern. -->
  <path d="M112 86 C120 80 126 84 130 86 C134 84 140 80 148 86 C140 92 134 90 130 92 C126 90 120 92 112 86 Z" fill={INK} />
  <rect x="104" y="78" width="52" height="8" rx="3" fill={IRON} stroke={INK} stroke-width="3" />
{/snippet}

<svg class="switchman" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="140" cy="226" rx="80" ry="8" fill={INK} />
  <ellipse cx="140" cy="226" rx="80" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.right.d} w={8} inner={IRON_L} />
      {@render body(pose)}
      {@render head(pose.eyes)}
      <Glove x={pose.right.hand[0]} y={pose.right.hand[1]} rot={pose.right.hand[2]} s={1.4} />
      {#if frame === 'attack-windup'}
        {@render lamp(60, 26, -20)}
      {:else if frame === 'attack'}
        {@render lamp(34, 56, -60, 1)}
        <path d="M54 40 q-10 -4 -18 2 M54 80 q-10 6 -18 2" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
      {:else if frame === 'hurt'}
        <path d="M100 20 l-10 -6 M98 36 l-12 0 M162 20 l10 -6 M164 36 l12 0" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- Toppled across a stretch of rail, blade flopped and lantern out; shrunk to stay in the sprite box. -->
    <path d="M10 222 H250 M10 212 H250" stroke={INK} stroke-width="4" />
    {#each [30, 70, 110, 150, 190, 230] as x}<rect x={x - 6} y="208" width="12" height="18" fill={WOOD} stroke={INK} stroke-width="2" />{/each}
    <g transform="translate(140 206) rotate(-86) scale(0.64) translate(-130 -206)">
      {@render body({ ...POSES.hurt, blade: 60, lever: 40 })}
      {@render head('flicker')}
    </g>
    {@render lamp(40, 196, 70, 0.8)}
    <path d="M214 150 l6 -10 l6 10 l-10 -6 h8 Z M230 132 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .switchman {
    display: block;
    flex: none;
  }
</style>
