<script lang="ts">
  // The Overwound Watch's projectile: a coiled steel mainspring, wound one tick too tight.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="-20 -20 40 40" width={size} height={size} aria-hidden="true">
  <path d="M0 0 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0 a14 14 0 1 1 28 0 l4 -6" fill="none" stroke="#111111" stroke-width="4.5" stroke-linecap="round" />
  <path d="M0 0 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0 a14 14 0 1 1 28 0 l4 -6" fill="none" stroke="#8a9499" stroke-width="2" stroke-linecap="round" />
</svg>
