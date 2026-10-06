<script lang="ts">
  // Where the hanger lands: a ticket punched full of holes, with a round of confetti.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <rect x="-24" y="-16" width="48" height="32" rx="3" fill="#f3e2c0" stroke="#111111" stroke-width="3" transform="rotate(-8)" />
  <g transform="rotate(-8)" fill="#111111"><circle cx="-12" cy="-4" r="4" /><circle cx="2" cy="4" r="4" /><circle cx="14" cy="-6" r="4" /></g>
  {#each [[-36, -30, '#7a2f3a'], [34, -34, '#d9a845'], [40, 22, '#7a2f3a'], [-40, 24, '#d9a845'], [0, -42, '#aab3bb'], [4, 40, '#aab3bb']] as [x, y, c]}<circle cx={x} cy={y} r="5" fill={String(c)} stroke="#111111" stroke-width="2" />{/each}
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
