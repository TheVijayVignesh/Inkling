<script lang="ts">
  // The Ronin's projectile: a tall crescent of ink and light skimming low across the arena (flies right to left).
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 80" width={(size * 2.6 * 48) / 80} height={size * 2.6} aria-hidden="true">
  <path d="M30 76 L46 74 M32 40 L47 40 M30 4 L46 6" stroke="#111111" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
  <path d="M20 2 C-4 22 -4 58 20 78 C8 58 8 22 20 2 Z" fill="#ff6b3d" opacity="0.45" />
  <path d="M22 4 C2 24 2 56 22 76 C13 56 13 24 22 4 Z" fill="#ffffff" stroke="#111111" stroke-width="2" stroke-linejoin="round" />
</svg>
