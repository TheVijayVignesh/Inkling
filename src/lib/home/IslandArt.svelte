<script lang="ts">
  // One island of the world map: a sandy blob with a grassy top and a landmark per language. Decorative (aria-hidden):
  // the link around it names the island. Hard #111 outlines in both modes (the island sits on the vivid sea, and vivid
  // fills keep dark ink); fills are the theme's reward and read colours plus the fixed boss-art colours.
  import type { IslandArt } from './worldMap';

  let { art, flip = false, size = 160 }: { art: IslandArt; flip?: boolean; size?: number } = $props();

  const INK = '#111111';
  const PAPER = '#fbf3dc';
  const WOOD = '#9a6634';
  const RED = '#e63946';
  const PURPLE = '#5b2a86';
  const LEAF = '#3f8f5a';
  const ROCK = '#a79f90';
</script>

<svg class="island" viewBox="-80 -78 160 130" width={size} height={(size * 130) / 160} aria-hidden="true" data-art={art}>
  <g stroke={INK} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <!-- Sand, then grass -->
      <path d="M-68 20 C-70 2 -38 -6 2 -5 C46 -4 72 6 70 24 C68 40 38 46 -2 45 C-44 44 -66 36 -68 20 Z" fill="var(--reward)" />
      <path d="M-54 14 C-55 2 -30 -2 2 -2 C38 -1 56 6 54 16 C52 26 28 30 0 29 C-30 28 -53 24 -54 14 Z" fill="var(--read)" />
      <path d="M-30 20 l4 -5 M-18 24 l3 -5 M22 22 l4 -6 M36 18 l3 -5" fill="none" stroke-width="2" />
    </g>

    {#if art === 'palms'}
      <path d="M-14 12 C-16 -10 -10 -30 -2 -44" fill="none" stroke={WOOD} stroke-width="7" />
      <path d="M-14 12 C-16 -10 -10 -30 -2 -44" fill="none" stroke-width="2" stroke-dasharray="1 6" />
      <path d="M-2 -44 C-20 -56 -36 -48 -40 -38 C-28 -44 -14 -44 -2 -44 Z M-2 -44 C10 -60 30 -58 36 -46 C22 -50 10 -48 -2 -44 Z M-2 -44 C-10 -30 -6 -20 -2 -16 C2 -26 2 -36 -2 -44 Z M-2 -44 C14 -40 26 -30 28 -20 C16 -30 6 -38 -2 -44 Z" fill={LEAF} />
      <path d="M22 14 C22 2 26 -12 32 -20" fill="none" stroke={WOOD} stroke-width="6" />
      <path d="M32 -20 C20 -30 8 -26 6 -18 C16 -22 24 -22 32 -20 Z M32 -20 C42 -32 56 -28 58 -20 C48 -22 40 -22 32 -20 Z" fill={LEAF} />
      <circle cx="-6" cy="-40" r="3.5" fill={WOOD} /><circle cx="2" cy="-38" r="3.5" fill={WOOD} />
    {:else if art === 'lighthouse'}
      <path d="M-30 -24 L-62 -38 M-30 -18 L-64 -14 M30 -24 L62 -38 M30 -18 L64 -14" fill="none" stroke-width="2" stroke-dasharray="5 4" />
      <path d="M-12 12 L-8 -36 L8 -36 L12 12 Z" fill="#ffffff" />
      <path d="M-10.8 -2 L10.8 -2 L10 -12 L-10 -12 Z M-9.2 -22 L9.2 -22 L8.6 -30 L-8.6 -30 Z" fill={RED} />
      <rect x="-10" y="-50" width="20" height="14" fill="var(--reward)" />
      <path d="M-13 -50 L0 -62 L13 -50 Z" fill={RED} />
      <path d="M-4 12 v-10 h8 v10" fill={WOOD} />
    {:else if art === 'windmill'}
      <path d="M-14 14 L-9 -24 L9 -24 L14 14 Z" fill={PAPER} />
      <path d="M-4 14 v-12 a4 4 0 0 1 8 0 v12" fill={WOOD} />
      <path d="M-12 -24 L0 -34 L12 -24 Z" fill={RED} />
      <g transform="translate(0 -30) rotate(20)">
        <path d="M0 0 L4 -40 L-6 -40 Z M0 0 L40 4 L40 -6 Z M0 0 L-4 40 L6 40 Z M0 0 L-40 -4 L-40 6 Z" fill="#ffffff" />
      </g>
      <circle cx="0" cy="-30" r="4" fill={INK} />
    {:else if art === 'library'}
      <!-- A stack of disks: a database, on a little plinth -->
      <rect x="-26" y="4" width="52" height="10" fill={PAPER} />
      {#each [-6, -22, -38] as y (y)}
        <path d="M-22 {y} v10 a22 7 0 0 0 44 0 v-10" fill="var(--info)" />
        <ellipse cx="0" cy={y} rx="22" ry="7" fill="var(--info)" />
      {/each}
      <ellipse cx="0" cy="-38" rx="12" ry="3.5" fill="#ffffff" stroke-width="2" />
    {:else if art === 'mountain'}
      <path d="M-50 14 L-18 -44 L4 -8 L18 -30 L48 14 Z" fill={ROCK} />
      <path d="M-29 -24 L-18 -44 L-7 -24 L-12 -28 L-18 -22 L-24 -28 Z M11 -19 L18 -30 L26 -18 L21 -21 L17 -16 Z" fill="#ffffff" />
      <path d="M-30 4 l8 -12 M24 4 l6 -9" fill="none" stroke-width="2" />
    {:else if art === 'castle'}
      <path d="M-30 14 V-18 h8 v-6 h6 v6 h8 v-6 h6 v6 h8 v-6 h6 v6 h8 v-6 h6 v6 h4 V14 Z" fill={PAPER} transform="translate(0 0)" />
      <path d="M-38 14 V-30 h4 v-5 h4 v5 h4 v-5 h4 v5 h4 V14 Z M18 14 V-30 h4 v-5 h4 v5 h4 v-5 h4 v5 h4 V14 Z" fill={PAPER} />
      <path d="M-8 14 v-14 a8 8 0 0 1 16 0 v14 Z" fill={WOOD} />
      <path d="M-28 -35 v-16 l12 4 l-12 4 M28 -35 v-16 l12 4 l-12 4" fill={RED} />
      <rect x="-31" y="-20" width="5" height="7" fill={INK} stroke="none" /><rect x="25" y="-20" width="5" height="7" fill={INK} stroke="none" />
    {:else if art === 'volcano'}
      <path d="M-30 -58 a7 7 0 0 1 10 -8 a8 8 0 0 1 14 2 a6 6 0 0 1 4 10 Z" fill="#ffffff" stroke-width="2" />
      <path d="M-50 14 L-14 -36 L12 -36 L50 14 Z" fill={WOOD} />
      <path d="M-14 -36 L12 -36 L8 -28 L4 -32 L0 -20 L-4 -30 L-8 -24 Z" fill={RED} />
      <path d="M-20 -6 l6 -8 M20 0 l-5 -9" fill="none" stroke-width="2" />
    {:else if art === 'jungle'}
      <path d="M-40 10 C-46 -14 -26 -30 -14 -20 C-10 -40 16 -42 20 -22 C36 -28 50 -10 42 10 Z" fill={LEAF} />
      <path d="M-20 -2 C-14 -12 -4 -12 0 -4 M14 -6 C20 -14 28 -12 30 -4" fill="none" stroke-width="2" />
      <!-- A friendly snake coiled in front -->
      <path d="M-30 18 C-30 8 -12 6 -10 14 C-8 22 10 22 12 12 C14 4 30 4 32 12" fill="none" stroke-width="9" />
      <path d="M-30 18 C-30 8 -12 6 -10 14 C-8 22 10 22 12 12 C14 4 30 4 32 12" fill="none" stroke="var(--reward)" stroke-width="5" />
      <circle cx="32" cy="10" r="5.5" fill="var(--reward)" />
      <circle cx="33.5" cy="8.5" r="1.4" fill={INK} stroke="none" />
    {:else}
      <path d="M-18 14 V-10 H18 V14 Z" fill={PAPER} />
      <path d="M-26 -8 L0 -32 L26 -8 Z" fill="var(--reward)" />
      <path d="M-16 -14 l6 -6 M-4 -16 l6 -8 M8 -14 l6 -6" fill="none" stroke-width="2" />
      <path d="M-5 14 v-14 h10 v14" fill={WOOD} />
      <path d="M30 14 v-22 l12 5 l-12 5" fill={PURPLE} />
    {/if}
  </g>
</svg>

<style>
  .island {
    display: block;
    overflow: visible;
  }
</style>
