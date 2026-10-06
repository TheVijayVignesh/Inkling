<script lang="ts">
  // The Attendant's projectile: an empty wire coat hanger, spinning.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <g fill="none" stroke="#111111" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 14 C24 8 30 6 30 2 C30 -2 22 -2 22 2" /><path d="M24 14 L6 28 H42 Z" /></g>
  <g fill="none" stroke="#aab3bb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 14 C24 8 30 6 30 2 C30 -2 22 -2 22 2" /><path d="M24 14 L6 28 H42 Z" /></g>
</svg>
