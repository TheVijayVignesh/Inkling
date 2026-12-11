<script lang="ts">
  // The Double Ticket's projectile: two number tickets torn off together, one a step ahead of the other.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 34" width={size * 1.4} height={size} aria-hidden="true">
  <g transform="rotate(-14 18 18)">
    <path d="M4 10 H32 V26 H4 Z" fill="#f3e2c0" stroke="#111111" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M26 10 V26" stroke="#111111" stroke-width="1.3" stroke-dasharray="2.5 2.5" /><circle cx="9" cy="18" r="2.2" fill="#111111" />
    <path d="M14 15 h7 M14 21 h5" stroke="#8f2c24" stroke-width="2.2" stroke-linecap="round" />
  </g>
  <g transform="rotate(10 30 16)">
    <path d="M16 6 H44 V22 H16 Z" fill="#f3e2c0" stroke="#111111" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M38 6 V22" stroke="#111111" stroke-width="1.3" stroke-dasharray="2.5 2.5" /><circle cx="21" cy="14" r="2.2" fill="#111111" />
    <path d="M26 11 h7 M26 17 h5" stroke="#c8463a" stroke-width="2.2" stroke-linecap="round" />
  </g>
</svg>
