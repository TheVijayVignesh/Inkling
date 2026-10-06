<script lang="ts">
  // The Abacus clerk's projectile: two matched rows of beads on wires, flung together.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M3 9 H45 M3 23 H45" stroke="#111111" stroke-width="3" />
  {#each [8, 17, 26, 35, 42] as x}<circle cx={x} cy="9" r="4.6" fill="#d9a845" stroke="#111111" stroke-width="2" /><circle cx={x} cy="23" r="4.6" fill="#d9a845" stroke="#111111" stroke-width="2" />{/each}
</svg>
