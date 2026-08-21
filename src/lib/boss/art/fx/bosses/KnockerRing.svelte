<script lang="ts">
  // The Latch's projectile: a brass door-knocker ring on its little plate, trailed by a ghost of itself.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 64 40" width={size * 1.6} height={size} aria-hidden="true">
  <circle cx="46" cy="22" r="12" fill="none" stroke="#e0b13a" stroke-width="4" opacity="0.35" />
  <circle cx="20" cy="22" r="14" fill="none" stroke="#111111" stroke-width="8" />
  <circle cx="20" cy="22" r="14" fill="none" stroke="#e0b13a" stroke-width="4" />
  <rect x="13" y="2" width="14" height="10" rx="3" fill="#e0b13a" stroke="#111111" stroke-width="2" />
</svg>
