<script lang="ts">
  // Where the hourglass lands: it shatters into a burst of sand, a few grains still falling in a frozen stream.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-30 10 C-44 -4 -30 -26 -12 -20 C-8 -38 18 -38 20 -20 C38 -26 46 0 30 10 C40 26 18 38 4 28 C-8 40 -36 30 -30 10 Z" fill="#e0b25a" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <path d="M-16 0 C-10 -8 0 -8 4 -2 M8 10 C14 4 22 6 22 12" fill="none" stroke="#b8862e" stroke-width="2.6" stroke-linecap="round" />
  {#each [[-38, -30], [40, -28], [-42, 30], [44, 26], [0, -44], [-20, 42]] as [x, y]}<circle cx={x} cy={y} r="3" fill="#e0b25a" stroke="#111111" stroke-width="1.6" />{/each}
  <path d="M-34 -6 l-12 -4 M34 -8 l12 -6 M-10 34 l-4 10 M14 -36 l4 -8" stroke="#111111" stroke-width="3" stroke-linecap="round" />
  <path d="M-6 -14 l12 0 l-10 12 l10 0" fill="none" stroke="#dceced" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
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
