<script lang="ts">
  // Where the beads land: a plus sign snapped backwards into a minus, with a bracket peeling off.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-34 -30 C-44 -14 -44 14 -34 30" fill="none" stroke="#111111" stroke-width="9" stroke-linecap="round" />
  <path d="M-34 -30 C-44 -14 -44 14 -34 30" fill="none" stroke="#cfa03a" stroke-width="4.5" stroke-linecap="round" />
  <circle r="22" fill="#f3e2c0" stroke="#111111" stroke-width="3" />
  <path d="M-12 0 H12" stroke="#b3261e" stroke-width="7" stroke-linecap="round" />
  <path d="M30 -26 l8 8 M34 -34 l2 8 M24 22 l10 6" stroke="#111111" stroke-width="3" stroke-linecap="round" />
  {#each [[30, -2], [38, 10], [-6, 34], [4, -36]] as [x, y]}<circle cx={x} cy={y} r="4.4" fill="#d9a845" stroke="#111111" stroke-width="2" />{/each}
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
