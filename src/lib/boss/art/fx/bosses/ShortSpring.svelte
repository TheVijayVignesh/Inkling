<script lang="ts">
  // The Metronome's projectile: a coiled spring that should have doubled, with only one tiny extra loop.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M4 16 L8 6 L12 26 L16 6 L20 26 L24 6 L28 26 L32 6 L36 16 C40 22 44 18 42 12 C40 8 36 12 38 16" fill="none" stroke="#111111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" />
  <path d="M4 16 L8 6 L12 26 L16 6 L20 26 L24 6 L28 26 L32 6 L36 16 C40 22 44 18 42 12 C40 8 36 12 38 16" fill="none" stroke="#cfa03a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
</svg>
