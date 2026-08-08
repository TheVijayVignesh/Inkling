<script lang="ts">
  // Where Inkling's ink lands: a reward-colored comic star with an ink outline and ink flecks. Pops and fades.
  let { size = 86 }: { size?: number } = $props();
</script>

<svg class="impact" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path
    d="M0 -44 L10 -16 L38 -26 L20 -2 L44 14 L14 16 L16 44 L0 22 L-16 44 L-14 16 L-44 14 L-20 -2 L-38 -26 L-10 -16 Z"
    fill="var(--reward)"
    stroke="#111111"
    stroke-width="3"
    stroke-linejoin="round"
  />
  <circle cx="-30" cy="-36" r="3" fill="#111111" />
  <circle cx="34" cy="-38" r="2.5" fill="#111111" />
  <circle cx="38" cy="32" r="3" fill="#111111" />
</svg>

<style>
  .impact {
    display: block;
    animation: pop 460ms ease-out forwards;
  }
  @keyframes pop {
    0% {
      transform: scale(0.3) rotate(-20deg);
      opacity: 0;
    }
    30% {
      transform: scale(1.1) rotate(0deg);
      opacity: 1;
    }
    75% {
      opacity: 1;
    }
    100% {
      transform: scale(1);
      opacity: 0;
    }
  }
</style>
