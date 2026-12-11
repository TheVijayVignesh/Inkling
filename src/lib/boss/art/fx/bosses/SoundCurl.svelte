<script lang="ts">
  // The Early Herald's projectile: a curling blast of sound, three ink arcs around a tiny brass note.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 44 40" width={size * 1.1} height={size} aria-hidden="true">
  {#each [0, 1, 2] as i}<path d="M{12 + i * 9} {8 - i * 2} q{-10 - i * 3} {12 + i * 2} 0 {24 + i * 4}" fill="none" stroke="#111111" stroke-width="3.4" stroke-linecap="round" />{/each}
  <path d="M8 20 C8 14 14 12 16 16 C18 20 12 26 8 20 Z" fill="#d9a845" stroke="#111111" stroke-width="2" />
  <path d="M15 16 V4 q6 2 8 6" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
</svg>
