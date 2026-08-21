<script lang="ts">
  // The Folio's projectile: a stiff bookmark with a blank, notched tag and a tassel, flung edge-first.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 24 48" width={size * 0.6} height={size * 1.2} aria-hidden="true">
  <path d="M4 2 H20 V40 L12 34 L4 40 Z" fill="#f8f1de" stroke="#111111" stroke-width="2" stroke-linejoin="round" />
  <path d="M7 6 V34 M17 6 V34" stroke="#d4a537" stroke-width="1.5" />
  <path d="M12 2 C10 -2 14 -4 12 -8" fill="none" stroke="#a3263a" stroke-width="2" />
</svg>
