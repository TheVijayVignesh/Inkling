<script lang="ts">
  // Where the knot lands: noodles lash around the target in loops, with splashes of sauce. Wraps, then falls away.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="wrap" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g fill="none" stroke-linecap="round">
    <ellipse rx="40" ry="14" transform="rotate(-18)" stroke="#111111" stroke-width="7" />
    <ellipse rx="40" ry="14" transform="rotate(-18)" stroke="#f2d49b" stroke-width="3.5" />
    <ellipse rx="34" ry="12" transform="rotate(24)" stroke="#111111" stroke-width="7" />
    <ellipse rx="34" ry="12" transform="rotate(24)" stroke="#f2d49b" stroke-width="3.5" />
  </g>
  <path d="M-30 -30 C-38 -40 -26 -46 -22 -36 Z M34 26 C44 30 40 42 30 36 Z" fill="#c8442d" stroke="#111111" stroke-width="2" />
  <circle cx="-40" cy="14" r="4" fill="#c8442d" stroke="#111111" stroke-width="1.5" />
</svg>

<style>
  .wrap {
    display: block;
    animation: wrap 500ms ease-out forwards;
  }
  @keyframes wrap {
    0% {
      transform: scale(1.6) rotate(-40deg);
      opacity: 0;
    }
    35% {
      transform: scale(0.95) rotate(0deg);
      opacity: 1;
    }
    75% {
      transform: scale(1) translateY(0);
      opacity: 1;
    }
    100% {
      transform: scale(1) translateY(12px);
      opacity: 0;
    }
  }
</style>
