<script lang="ts">
  // Where the Ronin's slash lands: a clean diagonal cut that draws itself, and a claim tag knocked loose.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="cut" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path class="line" d="M-40 38 L40 -38" stroke="#111111" stroke-width="12" stroke-linecap="round" />
  <path class="line" d="M-40 38 L40 -38" stroke="#ffffff" stroke-width="6" stroke-linecap="round" />
  <path class="line" d="M-40 38 L40 -38" stroke="#ff6b3d" stroke-width="2" stroke-linecap="round" />
  <g class="tag">
    <rect x="18" y="8" width="13" height="18" rx="2" fill="#e2c38c" stroke="#111111" stroke-width="2" />
    <circle cx="24.5" cy="12" r="1.6" fill="#111111" />
  </g>
</svg>

<style>
  .cut {
    display: block;
    overflow: visible;
    animation: fade 480ms ease-out forwards;
  }
  .line {
    stroke-dasharray: 114;
    stroke-dashoffset: 114;
    animation: draw 140ms ease-out forwards;
  }
  .tag {
    transform-origin: 24px 16px;
    animation: tag 480ms ease-out forwards;
  }
  @keyframes draw {
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes tag {
    to {
      transform: translate(18px, -26px) rotate(70deg);
    }
  }
  @keyframes fade {
    0%,
    70% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
