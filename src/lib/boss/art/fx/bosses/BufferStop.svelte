<script lang="ts">
  // Where the lamp lands: slammed into a buffer stop at the end of a line, red light splashing out.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-46 34 H46 M-46 24 H46" stroke="#111111" stroke-width="3.4" />
  {#each [-34, -14, 6, 26] as x}<rect x={x - 4} y="20" width="8" height="18" fill="#7a5a3a" stroke="#111111" stroke-width="2" />{/each}
  <path d="M-18 24 V-10 H18 V24" fill="none" stroke="#111111" stroke-width="5" stroke-linejoin="round" />
  <rect x="-24" y="-20" width="48" height="14" rx="3" fill="#c23b2e" stroke="#111111" stroke-width="3" />
  <path d="M-14 -20 L-6 -6 M2 -20 L10 -6" stroke="#ffffff" stroke-width="4" />
  {#each [[-12, -13], [12, -13]] as [x, y]}<circle cx={x} cy={y} r="6" fill="#3a3f45" stroke="#111111" stroke-width="2.4" />{/each}
  <path d="M0 -28 l-6 -14 l10 6 l4 -14 l4 14 l10 -6 l-6 14" fill="#f6d77a" stroke="#111111" stroke-width="2.6" stroke-linejoin="round" />
  <path d="M-34 -24 l-10 -6 M34 -24 l10 -6 M-36 0 h-10 M36 0 h10" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
