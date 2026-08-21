<script lang="ts">
  // The Twin Conductor's projectile: two tickets with the same token, punched and flying together, overlapping.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 52 38" width={size * 1.4} height={size} aria-hidden="true">
  <g stroke="#111111" stroke-width="2" stroke-linejoin="round">
    <rect x="16" y="4" width="32" height="18" rx="2" fill="#f08a24" transform="rotate(10 32 13)" />
    <rect x="4" y="14" width="32" height="18" rx="2" fill="#f08a24" transform="rotate(-8 20 23)" />
  </g>
  <circle cx="14" cy="24" r="3" fill="#23305a" />
  <circle cx="38" cy="14" r="3" fill="#23305a" />
  <path d="M20 20 h10 M20 26 h8" stroke="#111111" stroke-width="1.2" />
</svg>
