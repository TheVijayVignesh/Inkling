<script lang="ts">
  // Where the tiles land: a little balance knocked lopsided, its needle swinging past true, beads flying off the high pan.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-8 36 L0 0 L8 36 Z" fill="#cfa03a" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <g transform="rotate(-22 0 0)">
    <path d="M-38 0 H38" stroke="#111111" stroke-width="7" stroke-linecap="round" /><path d="M-38 0 H38" stroke="#cfa03a" stroke-width="3.4" stroke-linecap="round" />
    <path d="M-44 4 h20 c-2 8 -18 8 -20 0 Z M24 4 h20 c-2 8 -18 8 -20 0 Z" fill="#cfa03a" stroke="#111111" stroke-width="2.4" stroke-linejoin="round" />
  </g>
  <path d="M0 0 L16 -34" stroke="#7a2a2a" stroke-width="4" stroke-linecap="round" />
  <circle cx="0" cy="0" r="5" fill="#9a7426" stroke="#111111" stroke-width="2.4" />
  {#each [[-30, -34], [-42, -20], [-20, -44]] as [x, y]}<circle cx={x} cy={y} r="4.5" fill="#5a6180" stroke="#111111" stroke-width="1.8" />{/each}
  <path d="M30 -30 l10 -8 M36 -14 l12 -2 M-44 30 l-6 6 M40 30 l8 6" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
