<script lang="ts" module>
  // "The Twin Conductor" (pg-boss #535: two jobs with the same singleton key are promoted together and collide). One
  // ticket-punch cabinet for a body with two heads on two necks: one pale and grinning, one ghost-blue and scowling,
  // each in a conductor's cap; four tangled arms, two of them wielding hole punches. The heads never agree.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const NAVY = '#23305a';
  const NAVY_DK = '#162040';
  const TICKET = '#f08a24';
  const SILVER = '#aab4bf';
  const FACE_A = '#f3e7d3';
  const FACE_B = '#cfe0e8';
  const BRASS = '#c79a3a';
  const MAW = '#2a0d14';

  type Face = 'grin' | 'scowl' | 'roar' | 'daze' | 'beam' | 'dead';
  type Hand = [x: number, y: number, rot: number, punch: boolean];
  interface Pose {
    tf: string;
    a: { tilt: number; face: Face };
    b: { tilt: number; face: Face };
    arms: { d: string; hand: Hand }[];
    stars?: boolean;
  }
  const IDLE_ARMS = [
    { d: 'M84 116 C60 124 50 144 58 162', hand: [58, 168, 190, false] as Hand },
    { d: 'M84 136 C110 150 150 154 186 168', hand: [190, 170, 120, true] as Hand },
    { d: 'M176 116 C200 124 210 144 202 162', hand: [202, 168, 170, false] as Hand },
    { d: 'M176 136 C150 150 110 154 74 168', hand: [70, 170, 240, true] as Hand },
  ];
  const POSES: Record<string, Pose> = {
    idle: { tf: '', a: { tilt: -6, face: 'grin' }, b: { tilt: 6, face: 'scowl' }, arms: IDLE_ARMS },
    'attack-windup': {
      tf: 'translate(6 0) rotate(4 130 222)',
      a: { tilt: -10, face: 'roar' },
      b: { tilt: 10, face: 'roar' },
      arms: [
        { d: 'M84 116 C64 104 58 84 66 66', hand: [66, 60, -10, true] },
        { d: 'M84 136 C62 140 50 156 54 172', hand: [54, 178, 190, false] },
        { d: 'M176 116 C200 102 208 80 200 62', hand: [200, 56, 10, true] },
        { d: 'M176 136 C198 140 210 156 206 172', hand: [206, 178, 170, false] },
      ],
    },
    attack: {
      tf: 'translate(-12 2) rotate(-6 130 222)',
      a: { tilt: -16, face: 'roar' },
      b: { tilt: -4, face: 'roar' },
      arms: [
        { d: 'M84 116 C60 110 40 104 20 104', hand: [16, 104, 250, true] },
        { d: 'M84 136 C60 136 40 132 22 130', hand: [18, 130, 260, true] },
        { d: 'M176 116 C196 124 204 140 200 156', hand: [200, 162, 170, false] },
        { d: 'M176 136 C194 150 196 168 186 182', hand: [184, 188, 160, false] },
      ],
    },
    hurt: {
      tf: 'translate(8 2) rotate(6 130 222)',
      a: { tilt: 18, face: 'daze' },
      b: { tilt: -18, face: 'daze' },
      stars: true,
      arms: [
        { d: 'M84 116 C62 102 56 82 62 64', hand: [62, 58, -10, false] },
        { d: 'M84 136 C62 136 50 150 52 166', hand: [52, 172, 190, true] },
        { d: 'M176 116 C202 110 216 96 220 78', hand: [220, 72, 20, false] },
        { d: 'M176 136 C200 140 212 156 208 172', hand: [208, 178, 170, true] },
      ],
    },
    victory: {
      tf: 'translate(0 -4)',
      a: { tilt: 14, face: 'beam' },
      b: { tilt: -14, face: 'beam' },
      arms: [
        { d: 'M84 116 C64 100 60 78 70 60', hand: [72, 54, 10, true] },
        { d: 'M84 136 C110 150 150 154 186 168', hand: [190, 170, 120, false] },
        { d: 'M176 116 C196 100 200 78 190 60', hand: [188, 54, -10, true] },
        { d: 'M176 136 C150 150 110 154 74 168', hand: [70, 170, 240, false] },
      ],
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet punch(x: number, y: number, rot: number)}
  <!-- A conductor's hole punch, jaws forward. -->
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2" stroke-linejoin="round">
    <path d="M-4 -8 L-6 -30 L0 -34 L2 -10 Z" fill={SILVER} />
    <path d="M4 -8 L8 -28 L14 -28 L10 -8 Z" fill={SILVER} />
    <circle cx="4" cy="-30" r="3" fill={NAVY} />
  </g>
{/snippet}

{#snippet head(x: number, tilt: number, face: Face, skin: string)}
  <g transform="rotate({tilt} {x} 92)">
    <path d="M{x - 5} 92 V78" stroke={INK} stroke-width="8" />
    <ellipse cx={x} cy="56" rx="24" ry="26" fill={skin} stroke={INK} stroke-width="3.5" />
    {#if face === 'dead'}
      <path d="M{x - 14} 50 l8 8 m0 -8 l-8 8 M{x + 4} 50 l8 8 m0 -8 l-8 8" stroke={INK} stroke-width="2.5" />
    {:else if face === 'daze'}
      <path d="M{x - 14} 54 q5 -6 10 0 M{x + 4} 54 q5 -6 10 0" fill="none" stroke={INK} stroke-width="2.5" />
    {:else}
      {#each [x - 9, x + 9] as ex}
        <circle cx={ex} cy="54" r="6.5" fill={W} stroke={INK} stroke-width="2" />
        <circle cx={ex - 2} cy="54" r={face === 'roar' ? 3.5 : 2.6} fill={INK} />
      {/each}
      {#if face === 'scowl'}<path d="M{x - 17} 44 L{x - 2} 49 M{x + 17} 44 L{x + 2} 49" stroke={INK} stroke-width="3.5" stroke-linecap="round" />{/if}
    {/if}
    {#if face === 'roar'}
      <ellipse cx={x} cy="71" rx="9" ry="7" fill={MAW} stroke={INK} stroke-width="2" />
    {:else if face === 'scowl'}
      <path d="M{x - 9} 72 Q{x} 66 {x + 9} 72" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else if face === 'daze' || face === 'dead'}
      <path d="M{x - 8} 70 l4 -3 l4 3 l4 -3 l4 3" fill="none" stroke={INK} stroke-width="2.2" />
    {:else}
      <path d="M{x - 11} 66 Q{x} {face === 'beam' ? 80 : 78} {x + 11} 66 Z" fill={MAW} stroke={INK} stroke-width="2.2" />
      <path d="M{x - 7} 68 l2 3 l2 -2 l2 3 l2 -2 l2 3 l2 -3" fill="none" stroke={W} stroke-width="1.4" />
    {/if}
    <!-- Conductor's cap with a brass badge. -->
    <path d="M{x - 22} 36 C{x - 20} 20 {x + 20} 20 {x + 22} 36 Z" fill={NAVY} stroke={INK} stroke-width="3" />
    <path d="M{x - 26} 36 H{x + 20} L{x + 14} 42 H{x - 30} Z" fill={NAVY_DK} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
    <circle cx={x} cy="30" r="4" fill={BRASS} stroke={INK} stroke-width="1.5" />
  </g>
{/snippet}

{#snippet cabinet()}
  <!-- The punch-machine body: a navy cabinet with a ticket slot spitting tickets, a dial, a side lever. -->
  <path d="M112 200 L108 222 M148 200 L152 222" stroke={NAVY} stroke-width="12" stroke-linecap="round" />
  <path d="M96 224 h20 M144 224 h20" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <rect x="80" y="92" width="100" height="110" rx="8" fill={NAVY} stroke={INK} stroke-width="3.5" />
  <rect x="88" y="100" width="84" height="94" rx="5" fill="none" stroke={BRASS} stroke-width="2" />
  <circle cx="130" cy="124" r="14" fill={W} stroke={INK} stroke-width="2.5" />
  <path d="M130 124 l8 -6" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  <rect x="104" y="152" width="52" height="8" rx="2" fill={INK} />
  <path d="M110 158 L104 186 L124 188 L128 160 Z M132 158 L136 190 L156 186 L148 158 Z" fill={TICKET} stroke={INK} stroke-width="2" stroke-linejoin="round" />
  <circle cx="114" cy="174" r="2.5" fill={NAVY} /><circle cx="144" cy="174" r="2.5" fill={NAVY} />
  <path d="M180 140 L196 120" stroke={INK} stroke-width="5" stroke-linecap="round" />
  <circle cx="198" cy="118" r="6" fill="#c0392b" stroke={INK} stroke-width="2" />
{/snippet}

<svg class="twins" viewBox="-4 6 264 236" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="88" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="88" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      {#each pose.arms as a}<Hose d={a.d} w={8} inner={NAVY} />{/each}
      {@render cabinet()}
      {@render head(104, pose.a.tilt, pose.a.face, FACE_A)}
      {@render head(156, pose.b.tilt, pose.b.face, FACE_B)}
      {#each pose.arms as a}
        {#if a.hand[3]}{@render punch(a.hand[0], a.hand[1], a.hand[2] + 180)}{/if}
        <Glove x={a.hand[0]} y={a.hand[1]} rot={a.hand[2]} s={1.3} />
      {/each}
    </g>
    {#if pose.stars}
      <path d="M130 8 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 Z" fill="#f2c230" stroke={INK} stroke-width="1.5" />
      <path d="M108 -4 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1 Z" fill="#f2c230" stroke={INK} stroke-width="1.2" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- Jammed: smoke from the slot, tickets spilled across the floor, both heads drooping back to back. -->
    <g transform="translate(0 20)">
      {@render cabinet()}
      {@render head(104, -40, 'dead', FACE_A)}
      {@render head(156, 40, 'dead', FACE_B)}
    </g>
    <path d="M128 170 C120 150 140 140 130 120 C124 108 134 98 130 86" fill="none" stroke="#8d8d99" stroke-width="6" stroke-linecap="round" />
    {#each [[40, 216, -20], [62, 222, 14], [196, 218, 30], [220, 222, -10]] as [x, y, r]}
      <rect x={x} {y} width="22" height="10" rx="1.5" fill={TICKET} stroke={INK} stroke-width="1.8" transform="rotate({r} {x + 11} {y + 5})" />
    {/each}
  {/if}
</svg>

<style>
  .twins {
    display: block;
    flex: none;
    overflow: visible;
  }
</style>
