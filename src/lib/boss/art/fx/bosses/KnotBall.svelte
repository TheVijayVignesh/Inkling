<script lang="ts">
  // The Knotmonger's projectile: three bundles crushed into one tangled ball of noodles, sauce-flecked, ends loose.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 48" width={size * 1.2} height={size * 1.2} aria-hidden="true">
  <g fill="none" stroke-linecap="round">
    <path d="M10 24 C10 8 38 8 38 24 C38 40 10 40 12 22 C14 10 34 12 34 26 C34 36 16 36 18 24 M38 24 C44 30 46 38 40 44 M10 24 C4 20 2 12 8 6" stroke="#111111" stroke-width="6" />
    <path d="M10 24 C10 8 38 8 38 24 C38 40 10 40 12 22 C14 10 34 12 34 26 C34 36 16 36 18 24 M38 24 C44 30 46 38 40 44 M10 24 C4 20 2 12 8 6" stroke="#f2d49b" stroke-width="3" />
  </g>
  <circle cx="28" cy="18" r="2.6" fill="#c8442d" stroke="#111111" stroke-width="1" />
  <circle cx="18" cy="32" r="2" fill="#c8442d" stroke="#111111" stroke-width="1" />
</svg>
