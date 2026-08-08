<script lang="ts">
  // Inkling's projectile: a fat drop of ink with a shine and two trailing droplets (flies left to right).
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={(size * 48) / 32} height={size} aria-hidden="true">
  <circle cx="7" cy="18" r="3" fill="#111111" />
  <circle cx="14" cy="12" r="4" fill="#111111" />
  <path d="M20 16 C20 8 30 3 46 16 C30 29 20 24 20 16 Z" fill="#111111" stroke="#efe4c6" stroke-width="2" />
  <ellipse cx="31" cy="12.5" rx="4" ry="2" fill="#ffffff" transform="rotate(-18 31 12.5)" />
</svg>
