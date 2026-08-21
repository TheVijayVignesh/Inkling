<script lang="ts">
  // Where a bookmark lands: torn-paper confetti bursts out and a blue "[?]" is stamped, an unresolved reference.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="burst" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g class="bits" fill="#f8f1de" stroke="#111111" stroke-width="1.8" stroke-linejoin="round">
    <path d="M-38 -24 l12 -4 l2 10 l-12 2 Z" />
    <path d="M26 -36 l12 4 l-4 10 l-10 -4 Z" />
    <path d="M30 22 l10 6 l-6 8 l-8 -6 Z" />
    <path d="M-34 26 l8 -8 l6 8 l-8 6 Z" />
    <path d="M-6 -44 l8 2 l-2 8 l-8 -2 Z" />
  </g>
  <g transform="rotate(-12)">
    <circle r="20" fill="#f8f1de" stroke="#25406b" stroke-width="4" />
    <text y="7" text-anchor="middle" font-size="22" font-family="Bangers, Impact, sans-serif" fill="#25406b">[?]</text>
  </g>
</svg>

<style>
  .burst {
    display: block;
    overflow: visible;
    animation: stamp 500ms ease-out forwards;
  }
  .bits {
    animation: spread 500ms ease-out forwards;
  }
  @keyframes stamp {
    0% {
      transform: scale(1.5);
      opacity: 0;
    }
    25% {
      transform: scale(0.95);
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
  @keyframes spread {
    from {
      transform: scale(0.4);
    }
    to {
      transform: scale(1.25);
    }
  }
</style>
