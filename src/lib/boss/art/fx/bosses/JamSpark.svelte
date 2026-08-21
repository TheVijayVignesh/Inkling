<script lang="ts">
  // Where the paired tickets land: two punched holes collide in a burst of orange sparks. JAM!
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="jam" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M0 -40 L8 -14 L34 -24 L16 -2 L40 12 L12 14 L14 40 L0 20 L-14 40 L-12 14 L-40 12 L-16 -2 L-34 -24 L-8 -14 Z" fill="#f08a24" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <circle cx="-7" cy="0" r="7" fill="#23305a" stroke="#111111" stroke-width="2" />
  <circle cx="7" cy="0" r="7" fill="#23305a" stroke="#111111" stroke-width="2" />
  <text x="0" y="-30" text-anchor="middle" font-size="16" font-family="Bangers, Impact, sans-serif" fill="#ffffff" stroke="#111111" stroke-width="1.2">JAM!</text>
</svg>

<style>
  .jam {
    display: block;
    overflow: visible;
    animation: pop 480ms ease-out forwards;
  }
  @keyframes pop {
    0% {
      transform: scale(0.3) rotate(20deg);
      opacity: 0;
    }
    30% {
      transform: scale(1.1) rotate(0);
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
