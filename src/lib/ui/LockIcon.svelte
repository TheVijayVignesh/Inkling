<script lang="ts">
  // A comic padlock: ink outline with a hard offset shadow, like the panels. Shut and yellow when locked; green with the
  // shackle lifted when open. Decorative: the words beside it say locked or open.
  let { open = false, size = 20 }: { open?: boolean; size?: number } = $props();
</script>

<svg class="lock" class:open width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
  <path d={open ? 'M7 11 V7.5 a5 5 0 0 1 9.4 -2.4' : 'M7 11 V7.5 a5 5 0 0 1 10 0 V11'} class="shackle" />
  <rect x="5" y="13" width="18" height="12" rx="2" class="shadow" />
  <rect x="3" y="11" width="18" height="12" rx="2" class="body" />
  <circle cx="12" cy="16" r="1.8" class="hole" />
  <path d="M12 16.5 V19.5" class="slot" />
</svg>

<style>
  .lock {
    flex: none;
  }
  .shackle {
    fill: none;
    stroke: var(--ink);
    stroke-width: 3.2;
    stroke-linecap: round;
  }
  .shadow,
  .hole {
    fill: var(--ink);
  }
  .body {
    fill: var(--reward);
    stroke: var(--ink);
    stroke-width: 2.6;
  }
  .open .body {
    fill: var(--read);
  }
  .slot {
    stroke: var(--ink);
    stroke-width: 2.2;
    stroke-linecap: round;
  }
</style>
