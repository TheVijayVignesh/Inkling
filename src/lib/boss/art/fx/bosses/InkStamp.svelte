<script lang="ts">
  // The Archivist's projectile: a rubber stamp with a wet red face, flung face first.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <rect x="16" y="2" width="9" height="12" rx="3" fill="#8a5a2b" stroke="#111111" stroke-width="2.5" />
  <rect x="8" y="12" width="26" height="8" rx="1.5" fill="#8a5a2b" stroke="#111111" stroke-width="2.5" />
  <rect x="9" y="20" width="24" height="6" fill="#b3261e" stroke="#111111" stroke-width="2" />
  <path d="M38 22 C42 20 46 24 43 28 C40 30 37 27 38 22 Z" fill="#b3261e" stroke="#111111" stroke-width="1.6" />
</svg>
