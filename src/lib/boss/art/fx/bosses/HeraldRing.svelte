<script lang="ts">
  // Where the blast lands: a hand bell ringing in concentric rings, the news delivered once and loudly.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  {#each [44, 34] as r}<circle cx="0" cy="0" r={r} fill="none" stroke="#111111" stroke-width="3" stroke-dasharray="10 7" />{/each}
  <path d="M-16 12 C-16 -10 -10 -20 0 -20 C10 -20 16 -10 16 12 L20 16 H-20 Z" fill="#d9a845" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <path d="M0 -20 V-28" stroke="#111111" stroke-width="5" stroke-linecap="round" />
  <circle cx="4" cy="20" r="5" fill="#9a7426" stroke="#111111" stroke-width="2.4" />
  <path d="M-8 -8 C-8 -12 -4 -14 -2 -14" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" />
  <path d="M-26 -4 l-10 -4 M26 -4 l10 -4 M-22 20 l-10 6 M22 20 l10 6" stroke="#111111" stroke-width="3" stroke-linecap="round" />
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
