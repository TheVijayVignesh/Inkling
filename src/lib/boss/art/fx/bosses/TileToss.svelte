<script lang="ts">
  // The Crooked Scale's projectile: two letter tiles thrown crossed, marked with a dot and a cross (no letters).
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 44 36" width={size * 1.2} height={size} aria-hidden="true">
  <g transform="rotate(-14 14 18)">
    <rect x="3" y="7" width="22" height="22" rx="3" fill="#f6efd8" stroke="#111111" stroke-width="2.4" />
    <circle cx="14" cy="18" r="3.4" fill="#7a2a2a" />
  </g>
  <g transform="rotate(16 30 16)">
    <rect x="19" y="5" width="22" height="22" rx="3" fill="#f6efd8" stroke="#111111" stroke-width="2.4" />
    <path d="M24 10 l12 12 M36 10 l-12 12" fill="none" stroke="#7a2a2a" stroke-width="2.2" stroke-linecap="round" />
  </g>
</svg>
