<script lang="ts">
  // The Stubborn Switchman's projectile: a red signal lamp, flung lens-first.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 32 40" width={size * 0.8} height={size} aria-hidden="true">
  <path d="M10 6 q6 -8 12 0" fill="none" stroke="#111111" stroke-width="2.6" />
  <rect x="4" y="8" width="24" height="30" rx="5" fill="#3a3f45" stroke="#111111" stroke-width="2.6" />
  <circle cx="16" cy="23" r="9" fill="#c23b2e" stroke="#111111" stroke-width="2.4" />
  <circle cx="13" cy="20" r="3" fill="#f6d77a" />
</svg>
