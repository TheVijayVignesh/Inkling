<script lang="ts">
  // Where the tag lands: a locker door flung open with a pencilled note jammed in where the luggage should be.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <rect x="-24" y="-34" width="40" height="64" rx="3" fill="#2f3b44" stroke="#111111" stroke-width="3" />
  <path d="M16 -34 L36 -26 V36 L16 30 Z" fill="#6b7f8a" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <circle cx="28" cy="2" r="3" fill="#cfa03a" stroke="#111111" stroke-width="1.8" />
  <g transform="rotate(-14) translate(-6 -2)">
    <rect x="-18" y="-12" width="32" height="24" rx="1.5" fill="#f0e3b4" stroke="#111111" stroke-width="2.6" />
    <path d="M-12 -4 C-8 -9 -6 0 -2 -4 C2 -8 4 0 8 -4 M-12 5 C-8 0 -4 9 0 5" fill="none" stroke="#6b6b6b" stroke-width="2" stroke-linecap="round" />
  </g>
  <path d="M-34 -36 l8 8 M-40 -22 l10 2 M-38 26 l9 -5 M-14 -44 v10" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
