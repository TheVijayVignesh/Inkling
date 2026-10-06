<script lang="ts">
  // The Magician's projectile: a ribbon of silver keys, tumbling.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 48 32" width={size * 1.5} height={size} aria-hidden="true">
  <path d="M4 18 C12 6 20 28 28 16 C34 8 40 14 44 12" fill="none" stroke="#111111" stroke-width="5" stroke-linecap="round" />
  <path d="M4 18 C12 6 20 28 28 16 C34 8 40 14 44 12" fill="none" stroke="#a32638" stroke-width="2.4" stroke-linecap="round" />
  {#each [[12, 14], [26, 20], [38, 12]] as [x, y]}
    <g transform="translate({x} {y}) rotate(25)"><circle r="4" fill="none" stroke="#111111" stroke-width="4.5" /><circle r="4" fill="none" stroke="#c9d1d8" stroke-width="2" /><path d="M4 0 h9 M10 0 v4" stroke="#111111" stroke-width="4.5" stroke-linecap="round" /><path d="M4 0 h9 M10 0 v4" stroke="#c9d1d8" stroke-width="2" stroke-linecap="round" /></g>
  {/each}
</svg>
