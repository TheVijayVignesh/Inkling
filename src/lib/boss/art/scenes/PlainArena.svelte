<script lang="ts">
  // Default arena for a boss without its own: the page halftone on a soft panel tone.
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="plain" data-mode={mode}>
  <rect width="1200" height="260" fill={mode === 'dark' ? '#2c2934' : '#f3ead6'} />
  <rect y="220" width="1200" height="40" fill={mode === 'dark' ? '#3a3644' : '#e6d9bd'} />
</svg>

<style>
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
