<script lang="ts">
  // Where the trunk lands: an empty trunk and a puff of dust, nothing inside.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-30 14 C-44 14 -42 -4 -28 -2 C-30 -18 -8 -22 -2 -10 C8 -22 30 -14 24 0 C40 -2 42 18 28 16 C20 28 -8 28 -30 14 Z" fill="#e6dcc6" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <path d="M-14 4 h4 M2 -4 h4 M12 8 h4" stroke="#111111" stroke-width="2.4" stroke-linecap="round" />
  <g stroke="#111111" stroke-width="3" stroke-linecap="round" fill="none"><path d="M-34 -34 l-6 -6 M34 -34 l6 -6 M0 -42 v-8" /></g>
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
