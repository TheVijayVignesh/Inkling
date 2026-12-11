<script lang="ts">
  // Where the tickets land: an order spike with a stack of slips impaled on it, one ticket fluttering loose beside it.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-34 -30 l-10 -8 M34 -30 l10 -8 M-40 0 h-8 M40 0 h8" stroke="#111111" stroke-width="3.2" stroke-linecap="round" />
  <ellipse cx="0" cy="36" rx="24" ry="7" fill="#8f2c24" stroke="#111111" stroke-width="3" />
  <path d="M0 36 V-36" stroke="#111111" stroke-width="5" stroke-linecap="round" />
  <path d="M0 36 V-36" stroke="#cfa03a" stroke-width="2" stroke-linecap="round" />
  {#each [[-2, 22, -8], [3, 10, 10], [-4, -2, -14], [2, -14, 6]] as [x, y, r]}
    <g transform="translate({x} {y}) rotate({r})">
      <path d="M-16 -7 H16 V7 H-16 Z" fill="#f3e2c0" stroke="#111111" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M-11 -2 h8 M-11 3 h5" stroke="#8f2c24" stroke-width="2" stroke-linecap="round" />
    </g>
  {/each}
  <g transform="translate(30 20) rotate(34)">
    <path d="M-12 -6 H12 V6 H-12 Z" fill="#f3e2c0" stroke="#111111" stroke-width="2.2" stroke-linejoin="round" />
    <circle cx="-7" cy="0" r="1.8" fill="#111111" />
  </g>
</svg>

<style>
  .fx {
    display: block;
    overflow: visible;
    animation: pop 460ms ease-out forwards;
  }
  @keyframes pop {
    0% {
      transform: scale(0.3);
      opacity: 0;
    }
    30% {
      transform: scale(1.15);
      opacity: 1;
    }
    60% {
      transform: scale(1);
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
