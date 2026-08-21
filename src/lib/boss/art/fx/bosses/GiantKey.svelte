<script lang="ts">
  // The Clerk's projectile: an oversized brass key with its number tag, tumbling end over end.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 72 36" width={size * 2} height={size} aria-hidden="true">
  <rect x="22" y="13" width="44" height="9" fill="#b8862b" stroke="#111111" stroke-width="2" />
  <path d="M54 22 v8 h5 v-4 h4 v5 h4 v-9" fill="#b8862b" stroke="#111111" stroke-width="2" stroke-linejoin="round" />
  <circle cx="14" cy="17" r="12" fill="#b8862b" stroke="#111111" stroke-width="2.5" />
  <circle cx="14" cy="17" r="5" fill="none" stroke="#111111" stroke-width="2" />
  <rect x="4" y="26" width="18" height="8" rx="1.5" fill="#e8d39b" stroke="#111111" stroke-width="1.5" />
</svg>
