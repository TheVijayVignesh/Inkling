<script lang="ts" module>
  // "The Double Ticket" (sonner: a custom toast's id is taken twice from the counter, so Cancel dismisses a ticket that
  // was never filed). A squat red take-a-number dispenser on bandy legs: a brass crank for one arm, a paper ticket roll
  // for a tongue, and two eyes that never look the same way.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const CREAM = '#efe4c6';
  const RED = '#c8463a';
  const RED_D = '#8f2c24';
  const BRASS = '#cfa03a';
  const PAPER = '#f3e2c0';

  type Eyes = 'odd' | 'wide' | 'shut' | 'smug';
  type Hand = [x: number, y: number, rot: number];
  interface Pose {
    tf: string;
    eyes: Eyes;
    arm: { d: string; hand: Hand };
    /** Crank angle (degrees) around the right shoulder. */
    crank: number;
    /** Ticket tongue: the path of the paper strip out of the slot. */
    tongue: string;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'odd',
      arm: { d: 'M82 120 C62 132 56 150 62 168', hand: [62, 174, 200] },
      crank: 20,
      tongue: 'M118 156 C116 172 124 182 120 196',
    },
    'attack-windup': {
      tf: 'translate(8 2) rotate(7 130 222)',
      eyes: 'wide',
      arm: { d: 'M82 120 C66 104 62 86 70 70', hand: [70, 64, 20] },
      crank: -70,
      tongue: 'M118 156 C114 164 118 170 116 176',
    },
    attack: {
      tf: 'translate(-12 2) rotate(-8 130 222)',
      eyes: 'wide',
      arm: { d: 'M82 120 C64 118 50 112 38 104', hand: [34, 102, 250] },
      crank: 160,
      tongue: 'M116 156 C96 168 74 160 56 172 C46 178 36 176 30 170',
    },
    hurt: {
      tf: 'translate(10 2) rotate(11 130 222)',
      eyes: 'shut',
      arm: { d: 'M82 120 C66 106 64 88 72 74', hand: [72, 68, -20] },
      crank: 90,
      tongue: 'M118 156 c-6 6 6 8 0 14 c-6 6 6 8 0 12',
    },
    victory: {
      tf: 'translate(0 -4)',
      eyes: 'smug',
      arm: { d: 'M82 120 C64 104 62 80 70 58', hand: [70, 52, 0] },
      crank: 0,
      tongue: 'M118 156 C118 166 122 170 120 176',
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet ticket(x: number, y: number, rot: number, s = 1)}
  <!-- A torn number ticket: a little paper tab with a punched hole and a perforated edge (no digits: no text in the art). -->
  <g transform="translate({x} {y}) rotate({rot}) scale({s})">
    <path d="M-14 -9 H14 V9 H-14 Z" fill={PAPER} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
    <path d="M8 -9 V9" stroke={INK} stroke-width="1.4" stroke-dasharray="2.5 2.5" />
    <circle cx="-8" cy="0" r="2.4" fill={INK} />
    <path d="M-3 -3 h7 M-3 3 h5" stroke={RED_D} stroke-width="2.2" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet body(f: string, p: Pose)}
  <!-- Bandy legs and big round shoes. -->
  <Hose d="M112 186 C104 202 112 212 106 222" w={8} />
  <Hose d="M148 186 C158 202 148 212 156 222" w={8} />
  <path d="M84 226 C84 214 112 212 116 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <path d="M176 226 C176 214 148 212 144 224 Z" fill={INK} stroke={CREAM} stroke-width="2" />
  <!-- The dispenser: a fat red drum with a darker rim, a brass band and a cap on top. -->
  <path d="M70 120 C70 70 190 70 190 120 C190 176 170 192 130 192 C90 192 70 176 70 120 Z" fill={RED} stroke={INK} stroke-width="4" stroke-linejoin="round" />
  <path d="M80 150 C96 178 164 178 180 150" fill="none" stroke={RED_D} stroke-width="7" stroke-linecap="round" />
  <path d="M74 106 C100 96 160 96 186 106" fill="none" stroke={BRASS} stroke-width="7" />
  <path d="M74 106 C100 96 160 96 186 106" fill="none" stroke={INK} stroke-width="1.6" />
  <path d="M100 82 C102 58 158 58 160 82 Z" fill={RED_D} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <rect x="122" y="50" width="16" height="12" rx="3" fill={BRASS} stroke={INK} stroke-width="2.5" />
  <!-- The ticket slot (a mouth) and the paper tongue curling out of it. -->
  <path d="M100 150 C112 160 148 160 160 150 L156 160 C146 166 114 166 104 160 Z" fill={INK} />
  <path d={p.tongue} fill="none" stroke={INK} stroke-width="13" stroke-linecap="round" />
  <path d={p.tongue} fill="none" stroke={PAPER} stroke-width="8.5" stroke-linecap="round" />
  <path d={p.tongue} fill="none" stroke={INK} stroke-width="1.2" stroke-dasharray="3 6" />
  <!-- The brass crank: an S-shaped handle on the right shoulder, turned by the pose. -->
  <g transform="rotate({p.crank} 186 118)">
    <path d="M186 118 L214 118" stroke={INK} stroke-width="9" stroke-linecap="round" />
    <path d="M186 118 L214 118" stroke={BRASS} stroke-width="5" stroke-linecap="round" />
    <path d="M214 118 L214 96" stroke={INK} stroke-width="8" stroke-linecap="round" />
    <path d="M214 118 L214 96" stroke={BRASS} stroke-width="4" stroke-linecap="round" />
    <ellipse cx="214" cy="92" rx="7" ry="9" fill={RED_D} stroke={INK} stroke-width="2.5" />
  </g>
  <circle cx="186" cy="118" r="7" fill={BRASS} stroke={INK} stroke-width="2.5" />
{/snippet}

{#snippet face(e: Eyes)}
  <!-- Two eyes that never agree: the left one glances back, the right one stares off the other way. -->
  {#each [[108, -1], [152, 1]] as [ex, dir]}
    {#if e === 'shut'}
      <path d="M{ex - 9} 116 l18 12 M{ex - 9} 128 l18 -12" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <ellipse cx={ex} cy="122" rx="12" ry="14" fill={W} stroke={INK} stroke-width="2.6" />
      {#if e === 'smug'}
        <path d="M{ex - 12} 116 Q{ex} 108 {ex + 12} 116 L{ex + 12} 120 L{ex - 12} 120 Z" fill={RED_D} stroke={INK} stroke-width="2" />
        <circle cx={ex + dir * 3} cy="126" r="4" fill={INK} />
      {:else if e === 'wide'}
        <circle cx={ex} cy="122" r="5.5" fill={INK} />
      {:else}
        <circle cx={ex + dir * 5} cy={122 + dir * 3} r="4.5" fill={INK} />
        <circle cx={ex + dir * 5 - 1.5} cy={122 + dir * 3 - 1.5} r="1.2" fill={W} />
      {/if}
    {/if}
  {/each}
  <path d="M96 104 l20 4 M164 104 l-20 4" stroke={INK} stroke-width="3" stroke-linecap="round" />
{/snippet}

<svg class="ticket" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="74" ry="8" fill={INK} />
  <ellipse cx="130" cy="226" rx="74" ry="8" fill="none" stroke={CREAM} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      <Hose d={pose.arm.d} w={8} inner={RED_D} />
      {@render body(frame, pose)}
      {@render face(pose.eyes)}
      <Glove x={pose.arm.hand[0]} y={pose.arm.hand[1]} rot={pose.arm.hand[2]} s={1.4} />
      {#if frame === 'attack-windup'}
        {@render ticket(70, 40, -20)}{@render ticket(84, 32, 15)}
      {:else if frame === 'attack'}
        {@render ticket(26, 146, -30, 1.1)}{@render ticket(30, 196, 20, 1.1)}
      {:else if frame === 'victory'}
        {@render ticket(70, 30, -8, 1.3)}
      {/if}
    </g>
  {:else if frame === 'defeated'}
    <!-- Keeled over on his back, shrunk and turned to stay inside the sprite box, the roll unspooled across the floor. -->
    <g transform="translate(150 200) rotate(-96) scale(0.66) translate(-130 -200)">
      {@render body('defeated', { ...POSES.hurt, tongue: 'M118 156 C118 160 120 162 120 164' })}
      {@render face('shut')}
    </g>
    <path d="M106 216 C92 206 80 226 62 216 C48 208 38 224 14 214" fill="none" stroke={INK} stroke-width="13" stroke-linecap="round" />
    <path d="M106 216 C92 206 80 226 62 216 C48 208 38 224 14 214" fill="none" stroke={PAPER} stroke-width="8.5" stroke-linecap="round" />
    <path d="M106 216 C92 206 80 226 62 216 C48 208 38 224 14 214" fill="none" stroke={INK} stroke-width="1.2" stroke-dasharray="3 6" />
    {@render ticket(60, 196, 30, 0.9)}{@render ticket(214, 206, -20, 0.9)}
    <path d="M206 160 l6 -10 l6 10 l-10 -6 h8 Z M222 142 l5 -8 l5 8 l-8 -5 h6 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .ticket {
    display: block;
    flex: none;
  }
</style>
