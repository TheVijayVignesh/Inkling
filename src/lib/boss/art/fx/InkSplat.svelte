<script lang="ts">
  // Where a fine lands: a splash of purple stamp ink with flecks. Splats and fades.
  let { size = 78 }: { size?: number } = $props();
</script>

<svg class="splat" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path
    d="M-6 -30 C6 -42 18 -20 28 -26 C40 -32 40 -12 30 -6 C44 0 36 18 24 16 C26 32 6 34 2 22 C-6 36 -26 30 -20 16 C-38 18 -40 -2 -26 -6 C-36 -20 -20 -30 -6 -30 Z"
    fill="#5b2a86"
    stroke="#111111"
    stroke-width="2.5"
  />
  <circle cx="-38" cy="-30" r="4" fill="#5b2a86" stroke="#111111" stroke-width="1.5" />
  <circle cx="40" cy="30" r="5" fill="#5b2a86" stroke="#111111" stroke-width="1.5" />
  <circle cx="-36" cy="30" r="3" fill="#5b2a86" stroke="#111111" stroke-width="1.5" />
</svg>

<style>
  .splat {
    display: block;
    animation: splat 480ms ease-out forwards;
  }
  @keyframes splat {
    0% {
      transform: scale(0.2);
      opacity: 0;
    }
    25% {
      transform: scale(1.15);
      opacity: 1;
    }
    70% {
      transform: scale(1);
      opacity: 0.95;
    }
    100% {
      transform: scale(1.05);
      opacity: 0;
    }
  }
</style>
