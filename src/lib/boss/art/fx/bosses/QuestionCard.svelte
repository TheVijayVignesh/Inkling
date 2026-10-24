<script lang="ts">
  // The Card Archivist's projectile: a ruled index card with a punched hole and a question squiggle.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <rect x="3" y="4" width="42" height="24" rx="2" fill="#f6efd8" stroke="#111111" stroke-width="3" />
  <path d="M7 11 H41 M7 17 H41" stroke="#111111" stroke-width="1.4" opacity="0.6" />
  <circle cx="24" cy="24" r="2" fill="#ffffff" stroke="#111111" stroke-width="1.4" />
  <path d="M11 10 C11 5 19 5 19 10 C19 13 15 13 15 16 M15 19.5 v0.5" fill="none" stroke="#111111" stroke-width="2.4" stroke-linecap="round" />
  <path d="M25 22 H40" stroke="#111111" stroke-width="2" stroke-linecap="round" />
</svg>
