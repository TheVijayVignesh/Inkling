<script lang="ts">
  // The Porter's projectile: a bouncing coil of measuring tape, its numbered strip whipping behind.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 60 40" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M28 22 C40 30 50 14 58 24" fill="none" stroke="#111111" stroke-width="8" stroke-linecap="round" />
  <path d="M28 22 C40 30 50 14 58 24" fill="none" stroke="#f2c230" stroke-width="5" stroke-linecap="round" />
  <path d="M36 25 l1 -3 M42 25 l1 -4 M48 21 l1 -3 M54 21 l1 -3" stroke="#111111" stroke-width="1.2" />
  <circle cx="20" cy="20" r="16" fill="#f2c230" stroke="#111111" stroke-width="2.5" />
  <path d="M20 20 m-8 0 a8 8 0 1 1 8 8 a5 5 0 1 1 -5 -5" fill="none" stroke="#111111" stroke-width="1.8" />
</svg>
