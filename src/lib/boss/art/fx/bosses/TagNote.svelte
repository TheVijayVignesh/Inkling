<script lang="ts">
  // The Comment Clerk's projectile: a luggage tag with a pencilled note scribbled after a small gap.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M3 16 L11 4 H44 V28 H11 Z" fill="#f0e3b4" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
  <circle cx="11" cy="16" r="2.6" fill="#ffffff" stroke="#111111" stroke-width="1.8" />
  <path d="M4 16 C-2 14 0 8 5 8" fill="none" stroke="#8a5a2b" stroke-width="2" stroke-linecap="round" />
  <path d="M17 12 H22" stroke="#111111" stroke-width="2.4" stroke-linecap="round" />
  <path d="M26 12 C29 8 31 16 34 12 C37 8 39 16 41 12 M18 21 C22 17 24 25 28 21 C31 18 33 24 38 21" fill="none" stroke="#6b6b6b" stroke-width="2" stroke-linecap="round" />
</svg>
