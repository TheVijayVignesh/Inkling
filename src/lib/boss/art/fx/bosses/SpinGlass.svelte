<script lang="ts">
  // The Stalled Hourglass's projectile: a small hourglass, its sand stuck in the top bulb.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 30 40" width={size * 0.75} height={size} aria-hidden="true">
  <rect x="3" y="2" width="24" height="6" rx="2.5" fill="#8a5a2b" stroke="#111111" stroke-width="2.2" />
  <rect x="3" y="32" width="24" height="6" rx="2.5" fill="#8a5a2b" stroke="#111111" stroke-width="2.2" />
  <path d="M6 8 C6 17 14 18 15 20 C16 22 24 23 24 32 H6 C6 23 14 22 15 20 C16 18 24 17 24 8 Z" fill="#dceced" stroke="#111111" stroke-width="2.2" stroke-linejoin="round" />
  <path d="M8 9 C9 14 21 14 22 9 Z" fill="#e0b25a" />
  <path d="M8 12 C9 15 11 16 12 17" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
</svg>
