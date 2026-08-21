<script lang="ts">
  // Where the alarm lands: a puff of grey smoke and a candle snuffed out, a curl rising from its wick.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="puff" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g fill="#b9b9c4" stroke="#111111" stroke-width="2.2">
    <circle cx="-18" cy="6" r="18" />
    <circle cx="6" cy="-10" r="20" />
    <circle cx="22" cy="10" r="16" />
    <circle cx="0" cy="16" r="16" />
  </g>
  <rect x="-5" y="4" width="10" height="20" fill="#f4ead0" stroke="#111111" stroke-width="2" />
  <path d="M0 4 V-2" stroke="#111111" stroke-width="2" />
  <path class="curl" d="M0 -2 C-8 -10 8 -16 0 -26 C-6 -34 4 -40 0 -46" fill="none" stroke="#5c5c66" stroke-width="3" stroke-linecap="round" />
</svg>

<style>
  .puff {
    display: block;
    animation: puff 520ms ease-out forwards;
  }
  @keyframes puff {
    0% {
      transform: scale(0.3);
      opacity: 0;
    }
    30% {
      transform: scale(1.1);
      opacity: 1;
    }
    75% {
      opacity: 1;
    }
    100% {
      transform: scale(1.2) translateY(-8px);
      opacity: 0;
    }
  }
</style>
