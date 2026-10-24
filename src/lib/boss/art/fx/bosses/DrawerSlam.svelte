<script lang="ts">
  // Where the card lands: a drawer slammed out of the cabinet, look-alike cards fanned out of it.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <rect x="-34" y="-8" width="68" height="34" rx="3" fill="#6f8a7a" stroke="#111111" stroke-width="3" />
  <rect x="-10" y="6" width="20" height="6" rx="2" fill="#cfa03a" stroke="#111111" stroke-width="2" />
  {#each [[-22, -24, -22], [-4, -30, -4], [14, -26, 14], [28, -18, 28]] as [x, y, r]}
    <g transform="translate({x} {y}) rotate({r})"><rect x="-12" y="-12" width="24" height="26" rx="1.5" fill="#f6efd8" stroke="#111111" stroke-width="2.4" /><path d="M-7 -5 h14 M-7 1 h14 M-7 7 h8" stroke="#111111" stroke-width="1.3" /></g>
  {/each}
  <path d="M-42 -4 l-8 -6 M42 -4 l8 -6 M0 -46 v-4" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
