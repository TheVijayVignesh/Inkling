<script lang="ts">
  // Heavenbreaker's Somersault: a golden-white auspicious cloud under Shadow's feet. Volume from two rows of puffs (a
  // warm, shaded back row and a bright front row with gold scroll curls), one gold outline round the whole cloud,
  // highlights on the tops, and two ruyi wisps trailing behind that curl at their ends. The front puffs are drawn over
  // Shadow (`front` layer) so its feet sink into the cloud. It bobs, the wisps drift and the curls turn slowly (still
  // with reduced motion). Scene coordinates of the shared viewBox; Shadow's feet land on the cloud top (y ≈ 157).
  import type { MascotPose } from '../../../home/model';
  import { tube } from './shape';

  // `scenery` is unused here (only the chariot carries a backdrop); declared so every mount takes the same props.
  let { pose = 'idle', layer = 'back', flare = false }: { pose?: MascotPose; layer?: 'back' | 'front'; flare?: boolean; scenery?: boolean } = $props();
  const uid = $props.id();
  const u = (n: string) => `url(#${uid}-${n})`;
  const GOLD = '#c9952a';
  const GOLD_D = '#8a5a12';

  const BACK: [number, number, number][] = [[40, 163, 8], [52, 156, 11], [68, 151, 13], [88, 148, 15], [108, 152, 12.5], [124, 158, 10], [134, 165, 6]];
  const FRONT: [number, number, number][] = [[36, 170, 6.5], [48, 167, 9], [64, 166, 12], [84, 167, 10], [100, 165, 12.5], [117, 168, 9], [130, 170, 6]];
  const curl = (x: number, y: number, r: number) =>
    `M${x - r} ${y} A${r} ${r} 0 1 1 ${x + r * 0.6} ${y + r * 0.8} A${r * 0.55} ${r * 0.55} 0 1 0 ${x - r * 0.1} ${y - r * 0.2}`;
  const WISPS = [
    tube([[40, 170], [24, 172], [10, 168], [2, 160], [6, 152], [13, 154]], [6, 5, 3.6, 2.2, 1.2, 0.4], 30).d,
    tube([[44, 160], [30, 156], [18, 156], [12, 150], [16, 144]], [4.6, 3.6, 2.4, 1.2, 0.3], 24).d,
  ];
  const rush = $derived(flare || pose === 'fighting');
</script>

{#snippet materials()}
  <defs>
    <radialGradient id="{uid}-puff" cx="0.42" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#ffffff" />
      <stop offset="0.55" stop-color="#fff6dc" />
      <stop offset="1" stop-color="#f1d083" />
    </radialGradient>
    <radialGradient id="{uid}-back" cx="0.45" cy="0.3" r="0.8">
      <stop offset="0" stop-color="#fff3cf" />
      <stop offset="0.6" stop-color="#f3d68a" />
      <stop offset="1" stop-color="#d2a447" />
    </radialGradient>
    <linearGradient id="{uid}-wisp" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#fff6dc" />
      <stop offset="1" stop-color="#f3d68a" />
    </linearGradient>
  </defs>
{/snippet}

{#snippet puffs(P: [number, number, number][], fill: string, curls: boolean)}
  <!-- one outline round the row: gold discs a little larger, then the fills over them -->
  <g fill={GOLD}>{#each P as [x, y, r]}<circle cx={x} cy={y} r={r + 1} />{/each}</g>
  <g fill={fill}>{#each P as [x, y, r]}<circle cx={x} cy={y} r={r} />{/each}</g>
  <g fill="#ffffff" opacity="0.75">{#each P as [x, y, r]}<ellipse cx={x - r * 0.25} cy={y - r * 0.55} rx={r * 0.45} ry={r * 0.22} />{/each}</g>
  {#if curls}
    <g class="curls" fill="none" stroke={GOLD} stroke-width="1" stroke-linecap="round">
      {#each P as [x, y, r]}{#if r > 11}<path d={curl(x + 1, y + 1, r * 0.4)} />{/if}{/each}
    </g>
  {/if}
{/snippet}

{#if layer === 'back'}
  {@render materials()}
  <g class="cloud" class:rush data-pose={pose}>
    <ellipse cx="82" cy="176" rx="44" ry="3.4" fill="#8a5a12" opacity="0.18" />
    <g class="wisps">
      {#each WISPS as d}<path {d} fill={u('wisp')} stroke={GOLD} stroke-width="0.9" stroke-linejoin="round" />{/each}
      <path d={curl(9, 156, 3)} fill="none" stroke={GOLD} stroke-width="0.9" stroke-linecap="round" />
    </g>
    {@render puffs(BACK, u('back'), false)}
    <path d="M40 172 C60 175 104 175 126 171" fill="none" stroke={GOLD_D} stroke-width="1.6" opacity="0.35" stroke-linecap="round" />
  </g>
{:else}
  {@render materials()}
  <g class="cloud" class:rush>
    {@render puffs(FRONT, u('puff'), true)}
    <path d="M30 172 C52 176 106 176 130 172" fill="none" stroke="#f3d68a" stroke-width="2.4" opacity="0.8" stroke-linecap="round" />
  </g>
{/if}

<style>
  .cloud {
    animation: bob 2.4s ease-in-out infinite alternate;
  }
  .wisps {
    animation: trail 1.9s ease-in-out infinite alternate;
  }
  .rush .wisps {
    animation-duration: 0.6s;
  }
  .curls {
    transform-box: fill-box;
    transform-origin: 50% 50%;
    animation: turn 6s ease-in-out infinite alternate;
  }
  @keyframes bob {
    to {
      transform: translateY(-2px);
    }
  }
  @keyframes trail {
    to {
      transform: translateX(-2.5px) skewX(4deg);
    }
  }
  @keyframes turn {
    to {
      transform: rotate(2deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .cloud,
    .wisps,
    .curls {
      animation: none;
    }
  }
</style>
