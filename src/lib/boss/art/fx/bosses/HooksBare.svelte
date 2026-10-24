<script lang="ts">
  // Where the coat lands: a rail of hooks swept bare, a few coats still hanging on the wrong side.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-42 -20 H42" stroke="#111111" stroke-width="7" stroke-linecap="round" />
  <path d="M-42 -20 H42" stroke="#cfa03a" stroke-width="3.5" stroke-linecap="round" />
  {#each [-30, -10, 10, 30] as x}<path d="M{x} -18 v10 q0 8 7 6" fill="none" stroke="#111111" stroke-width="3.2" stroke-linecap="round" />{/each}
  <path d="M-10 -8 L-20 26 H0 Z" fill="#5a6180" stroke="#111111" stroke-width="2.6" stroke-linejoin="round" />
  {#each [[26, 8, 20], [38, 22, 35], [20, 30, -15]] as [x, y, r]}<path d="M{x - 6} {y + 4} L{x} {y - 6} L{x + 6} {y + 4} Z" transform="rotate({r} {x} {y})" fill="#3a3f55" stroke="#111111" stroke-width="2" stroke-linejoin="round" />{/each}
  <path d="M-36 6 l-8 4 M-30 20 l-8 8 M-8 40 l2 8" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
