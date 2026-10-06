<script lang="ts">
  // The Proofreader's projectile: a red proofreader's delete mark, a looped squiggle with a tail.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M4 22 C4 10 14 8 16 16 C18 24 8 28 8 18 C8 6 28 6 28 16 L44 10" fill="none" stroke="#111111" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M4 22 C4 10 14 8 16 16 C18 24 8 28 8 18 C8 6 28 6 28 16 L44 10" fill="none" stroke="#b3261e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
</svg>
