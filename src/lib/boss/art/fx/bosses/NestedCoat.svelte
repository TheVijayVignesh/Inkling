<script lang="ts">
  // The Nesting Butler's projectile: a coat on a hanger with a smaller identical coat hung inside it.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M24 8 q0 -5 4 -5 q3 0 3 3" fill="none" stroke="#111111" stroke-width="2.4" stroke-linecap="round" />
  <path d="M3 28 L24 8 L45 28 Z" fill="#3a3f55" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <path d="M13 28 L24 17 L35 28 Z" fill="#5a6180" stroke="#111111" stroke-width="2.2" stroke-linejoin="round" />
  <circle cx="24" cy="24" r="1.8" fill="#cfa03a" stroke="#111111" stroke-width="1" />
</svg>
