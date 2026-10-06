<script lang="ts">
  // Where the keys land: a burst of silver keys and a tally lamp stuck at 1.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <g stroke="#111111" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M-30 -30 l6 4 l-2 -8 l8 6" /><path d="M30 -30 l-6 4 l2 -8 l-8 6" />
  </g>
  {#each [[-28, 6, -30], [26, -4, 40], [-6, 30, 80], [14, 26, 150]] as [x, y, r]}
    <g transform="translate({x} {y}) rotate({r})"><circle r="6" fill="none" stroke="#111111" stroke-width="6" /><circle r="6" fill="none" stroke="#c9d1d8" stroke-width="2.6" /><path d="M6 0 h14 M15 0 v6" stroke="#111111" stroke-width="6" stroke-linecap="round" /><path d="M6 0 h14 M15 0 v6" stroke="#c9d1d8" stroke-width="2.6" stroke-linecap="round" /></g>
  {/each}
  <circle r="13" fill="#ffd36a" stroke="#111111" stroke-width="2.6" /><path d="M-3 -6 l4 -3 v14" fill="none" stroke="#111111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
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
