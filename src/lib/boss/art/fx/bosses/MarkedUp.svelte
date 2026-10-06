<script lang="ts">
  // Where the mark lands: a red circle drawn round the line, with a caret and a pointing hand of ink spots.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <ellipse rx="34" ry="22" fill="none" stroke="#111111" stroke-width="8" /><ellipse rx="34" ry="22" fill="none" stroke="#b3261e" stroke-width="4" />
  <path d="M-20 -2 H20 M-20 8 H8" stroke="#111111" stroke-width="3" stroke-linecap="round" />
  <path d="M-8 -34 l8 -10 l8 10" fill="none" stroke="#b3261e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="36" cy="-30" r="4" fill="#2a3f8f" stroke="#111111" stroke-width="1.6" /><circle cx="-38" cy="30" r="5" fill="#2a3f8f" stroke="#111111" stroke-width="1.6" />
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
