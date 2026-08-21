<script lang="ts">
  // Where the tape lands: a hatbox drops onto the target with a hole punched through it, and a puff of dust.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="drop" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g class="box">
    <rect x="-26" y="-14" width="52" height="30" rx="5" fill="#e8a0a8" stroke="#111111" stroke-width="3" />
    <rect x="-30" y="-18" width="60" height="9" rx="4" fill="#e8a0a8" stroke="#111111" stroke-width="3" />
    <path d="M-8 -2 L-2 -8 L4 -2 L10 -6 L8 4 L2 8 L-6 6 Z" fill="#2a0d14" stroke="#111111" stroke-width="2" />
  </g>
  <g fill="#efe4c6" stroke="#111111" stroke-width="2">
    <circle cx="-34" cy="22" r="7" /><circle cx="34" cy="22" r="6" /><circle cx="-22" cy="28" r="5" /><circle cx="22" cy="30" r="5" />
  </g>
</svg>

<style>
  .drop {
    display: block;
    overflow: visible;
    animation: fade 520ms ease-out forwards;
  }
  .box {
    animation: fall 220ms cubic-bezier(0.5, 0, 1, 0.6) both;
  }
  @keyframes fall {
    from {
      transform: translateY(-40px);
    }
    to {
      transform: translateY(0);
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
