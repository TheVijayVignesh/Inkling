<script lang="ts">
  // The Conjurer's projectile: a small trunk, lid ajar, flung end over end.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <rect x="6" y="12" width="36" height="16" rx="2" fill="#9a6b34" stroke="#111111" stroke-width="2.6" />
  <path d="M6 12 C6 0 42 0 42 12 Z" fill="#9a6b34" stroke="#111111" stroke-width="2.6" stroke-linejoin="round" />
  <path d="M6 19 H42 M16 12 V28 M32 12 V28" stroke="#111111" stroke-width="1.8" /><rect x="21" y="14" width="6" height="7" fill="#cfa03a" stroke="#111111" stroke-width="1.6" />
</svg>
