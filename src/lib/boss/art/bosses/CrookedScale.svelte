<script lang="ts" module>
  // "The Crooked Scale" (strsim: Jaro counts a transposition for every backward step instead of half the mismatched
  // pairs). A brass balance scale come to life: the beam is his shoulders, the pans hang from his gloves, and his head is
  // a monocled gauge whose needle nose always settles a little off true.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const BRASS = '#cfa03a';
  const BRASS_D = '#9a7426';
  const OX = '#7a2a2a';
  const OX_L = '#a0443a';
  const FACE = '#f6efd8';
  const BEAD = '#5a6180';

  type Eyes = 'squint' | 'wide' | 'shut' | 'proud';
  interface Pose {
    tf: string;
    eyes: Eyes;
    /** Beam tilt (degrees, positive = right end down) and the needle's angle (0 = true). */
    beam: number;
    needle: number;
    /** Drop of the left pan below its chain point (hurt drops it). */
    leftDrop: number;
    monocle: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: { tf: '', eyes: 'squint', beam: 6, needle: 14, leftDrop: 0, monocle: true },
    'attack-windup': { tf: 'translate(6 0) rotate(5 130 222)', eyes: 'wide', beam: -22, needle: -30, leftDrop: 0, monocle: true },
    attack: { tf: 'translate(-12 2) rotate(-7 130 222)', eyes: 'wide', beam: 24, needle: 40, leftDrop: 0, monocle: true },
    hurt: { tf: 'translate(10 2) rotate(10 130 222)', eyes: 'shut', beam: -14, needle: -60, leftDrop: 26, monocle: false },
    victory: { tf: 'translate(0 -4)', eyes: 'proud', beam: 0, needle: 22, leftDrop: 0, monocle: true },
  };
  const pose = $derived(POSES[frame]);
  // Beam ends in the beam's own frame (pivot at 130, 96).
  const L = 56;
</script>

{#snippet tiles(x: number, y: number, rot: number)}
  <!-- Two crossed letter tiles, marked with a dot and a cross rather than letters (no text in the art). -->
  <g transform="translate({x} {y}) rotate({rot})">
    <rect x="-12" y="-12" width="22" height="22" rx="3" fill={FACE} stroke={INK} stroke-width="2.4" transform="rotate(-12)" />
    <circle cx="-1" cy="-1" r="3.2" fill={OX} transform="rotate(-12)" />
    <rect x="0" y="-4" width="22" height="22" rx="3" fill={FACE} stroke={INK} stroke-width="2.4" transform="rotate(14)" />
    <path d="M5 4 l12 12 M17 4 l-12 12" fill="none" stroke={OX} stroke-width="2.2" stroke-linecap="round" transform="rotate(14)" />
  </g>
{/snippet}

{#snippet pan(x: number, y: number, drop: number, beads: number)}
  <!-- Chains from the beam end down to a shallow brass pan with a few beads in it. -->
  <path d="M{x} {y} L{x - 18} {y + 40 + drop} M{x} {y} L{x + 18} {y + 40 + drop}" stroke={INK} stroke-width="2" stroke-dasharray="4 2" />
  <path d="M{x - 26} {y + 40 + drop} H{x + 26} C{x + 22} {y + 54 + drop} {x - 22} {y + 54 + drop} {x - 26} {y + 40 + drop} Z" fill={BRASS} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  {#each Array.from({ length: beads }, (_, i) => i) as i}<circle cx={x - 10 + i * 10} cy={y + 36 + drop} r="5" fill={BEAD} stroke={INK} stroke-width="1.8" />{/each}
{/snippet}

{#snippet body(p: Pose, f: string)}
  <!-- Stubby legs under a stepped oxblood plinth, then the fluted brass pillar. -->
  <Hose d="M116 206 C112 214 114 218 110 222" w={8} />
  <Hose d="M144 206 C148 214 146 218 150 222" w={8} />
  <path d="M88 226 C88 214 110 212 114 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M172 226 C172 214 150 212 146 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <rect x="88" y="190" width="84" height="18" rx="4" fill={OX} stroke={INK} stroke-width="3.5" />
  <rect x="98" y="176" width="64" height="16" rx="4" fill={OX_L} stroke={INK} stroke-width="3" />
  <path d="M116 176 L120 100 H140 L144 176 Z" fill={BRASS} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  {#each [124, 130, 136] as x}<path d="M{x} 106 V170" stroke={BRASS_D} stroke-width="2" />{/each}
  <!-- The beam and both pans, tilted by the pose; the arms are hoses out to the beam ends. -->
  <g transform="rotate({p.beam} 130 96)">
    <Hose d="M126 102 C110 108 92 104 {130 - L} 96" w={7} inner={OX} />
    <Hose d="M134 102 C150 108 168 104 {130 + L} 96" w={7} inner={OX} />
    <path d="M{130 - L - 6} 96 H{130 + L + 6}" stroke={INK} stroke-width="9" stroke-linecap="round" />
    <path d="M{130 - L - 6} 96 H{130 + L + 6}" stroke={BRASS} stroke-width="5" stroke-linecap="round" />
    <circle cx="130" cy="96" r="7" fill={BRASS_D} stroke={INK} stroke-width="2.5" />
  </g>
  <!-- Pans hang straight down from where the beam ends are after the tilt. -->
  {@const rad = (p.beam * Math.PI) / 180}
  {@const lx = 130 - L * Math.cos(rad)}
  {@const ly = 96 - L * Math.sin(rad)}
  {@const rx = 130 + L * Math.cos(rad)}
  {@const ry = 96 + L * Math.sin(rad)}
  {@render pan(lx, ly, p.leftDrop, f === 'attack-windup' ? 0 : 2)}
  {@render pan(rx, ry, 0, 3)}
  <Glove x={lx} y={ly - 4} rot={180} s={1.2} />
  <Glove x={rx} y={ry - 4} rot={180} s={1.2} />
{/snippet}

{#snippet head(p: Pose)}
  <!-- A round gauge for a head: graduated rim, monocle, squint, and the needle as his nose. -->
  <circle cx="130" cy="52" r="36" fill={FACE} stroke={INK} stroke-width="4" />
  <circle cx="130" cy="52" r="36" fill="none" stroke={BRASS} stroke-width="3" stroke-dasharray="2 5" transform="rotate(-90 130 52)" />
  {#each Array.from({ length: 9 }, (_, i) => i) as k}
    {@const a = ((k - 4) * 18 * Math.PI) / 180}
    <path d="M{130 + 30 * Math.sin(a)} {52 - 30 * Math.cos(a)} L{130 + 25 * Math.sin(a)} {52 - 25 * Math.cos(a)}" stroke={INK} stroke-width={k === 4 ? 3 : 1.8} />
  {/each}
  {#each [[116, 46], [144, 46]] as [ex, ey], i}
    {#if p.eyes === 'shut'}
      <path d="M{ex - 6} {ey - 4} l12 8 M{ex - 6} {ey + 4} l12 -8" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
    {:else if p.eyes === 'squint' && i === 0}
      <path d="M{ex - 7} {ey} q7 -4 14 0" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <circle cx={ex} cy={ey} r={p.eyes === 'wide' ? 7 : 6} fill={W} stroke={INK} stroke-width="2" />
      <circle cx={ex + (p.eyes === 'proud' ? 0 : 1.5)} cy={ey + (p.eyes === 'proud' ? -1.5 : 0)} r="3" fill={INK} />
      {#if p.eyes === 'proud'}<path d="M{ex - 7} {ey - 5} q7 -6 14 0" fill="none" stroke={INK} stroke-width="2.6" />{/if}
    {/if}
  {/each}
  {#if p.monocle}
    <circle cx="144" cy="46" r="10" fill="none" stroke={BRASS_D} stroke-width="3" /><path d="M153 51 C160 60 158 72 150 80" fill="none" stroke={INK} stroke-width="1.6" />
  {/if}
  <!-- The needle nose: from the hub, pointing up and off true by the pose's angle. -->
  <g transform="rotate({p.needle} 130 58)">
    <path d="M130 58 L127 30 L130 22 L133 30 Z" fill={OX} stroke={INK} stroke-width="2" stroke-linejoin="round" />
  </g>
  <circle cx="130" cy="58" r="4.5" fill={BRASS} stroke={INK} stroke-width="2" />
  <path d="M118 70 q12 {p.eyes === 'proud' ? 8 : 4} 24 0" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
  <!-- A little finial on top. -->
  <path d="M124 16 h12 l-6 -10 Z" fill={BRASS} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
{/snippet}

<svg class="scale" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="70" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="70" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      {@render body(pose, frame)}
      {@render head(pose)}
      {#if frame === 'attack-windup'}
        {@render tiles(48, 40, -10)}
      {:else if frame === 'attack'}
        {@render tiles(44, 62, 30)}
        <path d="M34 54 q-10 -4 -18 2 M36 86 q-10 6 -18 2" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
      {:else if frame === 'hurt'}
        <circle cx="196" cy="30" r="9" fill="none" stroke={BRASS_D} stroke-width="3" />
        <path d="M182 22 l-6 -4 M186 14 l-2 -7" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- Slumped over on his plinth, pans spilled and beads rolling; shrunk and turned to stay in the sprite box. -->
    <g transform="translate(150 206) rotate(-78) scale(0.66) translate(-130 -206)">
      {@render body({ ...POSES.hurt, beam: 30, leftDrop: 0 }, 'defeated')}
      {@render head({ ...POSES.hurt })}
    </g>
    {#each [[52, 220], [70, 216], [90, 222], [222, 218]] as [x, y]}<circle cx={x} cy={y} r="6" fill={BEAD} stroke={INK} stroke-width="2" />{/each}
    <path d="M206 150 l6 -10 l6 10 l-10 -6 h8 Z M222 132 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .scale {
    display: block;
    flex: none;
  }
</style>
