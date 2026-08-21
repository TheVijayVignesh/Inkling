<script lang="ts">
  // Where the knocker lands: a brass bell swings and rings: DING!
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="ding" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g class="bell">
    <path d="M-18 10 C-18 -12 -12 -24 0 -24 C12 -24 18 -12 18 10 L24 16 H-24 Z" fill="#e0b13a" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
    <circle cx="0" cy="20" r="5" fill="#111111" />
    <rect x="-4" y="-30" width="8" height="7" rx="2" fill="#111111" />
  </g>
  <path d="M-32 -18 l-8 -6 M32 -18 l8 -6 M-34 4 h-10 M34 4 h10" stroke="#111111" stroke-width="3" stroke-linecap="round" />
  <text x="0" y="44" text-anchor="middle" font-size="18" font-family="Bangers, Impact, sans-serif" fill="#e0b13a" stroke="#111111" stroke-width="1.2">DING!</text>
</svg>

<style>
  .ding {
    display: block;
    overflow: visible;
    animation: fade 520ms ease-out forwards;
  }
  .bell {
    transform-origin: 0 -26px;
    animation: swing 520ms ease-out;
  }
  @keyframes swing {
    0% {
      transform: rotate(-28deg);
    }
    35% {
      transform: rotate(22deg);
    }
    65% {
      transform: rotate(-10deg);
    }
    100% {
      transform: rotate(0);
    }
  }
  @keyframes fade {
    0% {
      opacity: 0;
    }
    15%,
    75% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
