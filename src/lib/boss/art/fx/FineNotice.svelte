<script lang="ts">
  // The Phantom Fine's projectile: a stamped overdue notice, spun at the player.
  let { size = 40 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 44 32" width={(size * 44) / 32} height={size} aria-hidden="true">
  <rect x="2" y="3" width="40" height="26" rx="2" fill="#f6ecd2" stroke="#111111" stroke-width="2.5" />
  <path d="M7 10 H24 M7 15 H20 M7 20 H24" stroke="#b9ab86" stroke-width="1.5" />
  <circle cx="33" cy="17" r="7" fill="none" stroke="#5b2a86" stroke-width="2" />
  <text x="33" y="19.5" text-anchor="middle" font-size="6.5" font-family="Bangers, Impact, sans-serif" fill="#5b2a86">FINE</text>
</svg>
