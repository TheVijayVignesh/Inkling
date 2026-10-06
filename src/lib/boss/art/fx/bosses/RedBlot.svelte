<script lang="ts">
  // Where the stamp lands: a spreading red blot with splashes, the note swallowed unfiled.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-8 -22 C6 -30 24 -16 20 -2 C32 4 26 24 10 22 C4 36 -18 32 -16 16 C-32 14 -32 -6 -20 -8 C-24 -18 -16 -26 -8 -22 Z" fill="#b3261e" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <circle cx="30" cy="-30" r="5" fill="#b3261e" stroke="#111111" stroke-width="2" /><circle cx="-34" cy="26" r="4" fill="#b3261e" stroke="#111111" stroke-width="2" /><circle cx="36" cy="30" r="3" fill="#b3261e" stroke="#111111" stroke-width="1.6" />
  <path d="M-10 -4 h20 M-8 6 h16" stroke="#f3ead2" stroke-width="3" stroke-linecap="round" opacity="0.6" />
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
