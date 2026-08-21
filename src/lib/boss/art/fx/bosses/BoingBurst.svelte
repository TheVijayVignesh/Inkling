<script lang="ts">
  // Where the spring lands: a zigzag recoil shock and a BOING! as it snaps back too soon.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="boing" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g stroke="#111111" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M-30 -30 l6 4 l-2 -8 l8 6" />
    <path d="M30 -30 l-6 4 l2 -8 l-8 6" />
    <path d="M-36 10 l8 0 l-4 6 l8 0" />
    <path d="M36 10 l-8 0 l4 6 l-8 0" />
  </g>
  <circle r="12" fill="#cfa03a" stroke="#111111" stroke-width="2.5" />
  <path d="M-6 -2 L-2 4 L2 -4 L6 2" fill="none" stroke="#111111" stroke-width="2" />
  <text x="0" y="40" text-anchor="middle" font-size="18" font-family="Bangers, Impact, sans-serif" fill="#c0392b" stroke="#111111" stroke-width="1.2">BOING!</text>
</svg>

<style>
  .boing {
    display: block;
    overflow: visible;
    animation: boing 480ms ease-out forwards;
  }
  @keyframes boing {
    0% {
      transform: scale(0.4, 1.3);
      opacity: 0;
    }
    25% {
      transform: scale(1.25, 0.8);
      opacity: 1;
    }
    50% {
      transform: scale(0.92, 1.08);
    }
    75% {
      transform: scale(1);
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
