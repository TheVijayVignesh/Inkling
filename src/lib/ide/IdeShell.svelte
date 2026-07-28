<script lang="ts">
  import type { Snippet } from 'svelte';
  import Splitter from '../ui/Splitter.svelte';
  import { LIMITS, loadSizes, saveSizes } from './layout';

  interface Props {
    left: Snippet;
    center: Snippet;
    right: Snippet;
    bottom: Snippet;
  }

  let { left, center, right, bottom }: Props = $props();

  // Columns: left | split | center column | split | right. The bottom pane sits under the center column only.
  const SPLIT = 14;
  const MIN_CENTER_W = 280;
  const MIN_CENTER_H = 160;
  const PAD_X = 30; // .ide-shell horizontal padding
  const PAD_Y = 30;

  const initial = loadSizes();
  let leftW = $state(initial.left);
  let rightW = $state(initial.right);
  let bottomH = $state(initial.bottom);

  let shellW = $state(0);
  let shellH = $state(0);

  // Keep the center usable: a side pane can only grow into space the center can spare.
  const leftMax = $derived(
    shellW ? Math.max(LIMITS.left.min, Math.min(LIMITS.left.max, shellW - PAD_X - rightW - 2 * SPLIT - MIN_CENTER_W)) : LIMITS.left.max,
  );
  const rightMax = $derived(
    shellW ? Math.max(LIMITS.right.min, Math.min(LIMITS.right.max, shellW - PAD_X - leftW - 2 * SPLIT - MIN_CENTER_W)) : LIMITS.right.max,
  );
  const bottomMax = $derived(
    shellH ? Math.max(LIMITS.bottom.min, Math.min(LIMITS.bottom.max, shellH - PAD_Y - SPLIT - MIN_CENTER_H)) : LIMITS.bottom.max,
  );

  // Shrink panes that no longer fit (window got smaller).
  $effect(() => {
    if (leftW > leftMax) leftW = leftMax;
    if (rightW > rightMax) rightW = rightMax;
    if (bottomH > bottomMax) bottomH = bottomMax;
  });

  $effect(() => {
    saveSizes({ left: leftW, right: rightW, bottom: bottomH });
  });
</script>

<div
  class="ide-shell"
  bind:clientWidth={shellW}
  bind:clientHeight={shellH}
  style:grid-template-columns="{leftW}px {SPLIT}px minmax({MIN_CENTER_W}px, 1fr) {SPLIT}px {rightW}px"
>
  <div class="pane" id="ide-left" data-testid="pane-left">{@render left()}</div>
  <Splitter bind:value={leftW} min={LIMITS.left.min} max={leftMax} axis="x" label="Resize file tree" controls="ide-left" />
  <div
    class="center-col"
    style:grid-template-rows="minmax({MIN_CENTER_H}px, 1fr) {SPLIT}px {bottomH}px"
  >
    <div class="pane" id="ide-center" data-testid="pane-center">{@render center()}</div>
    <Splitter
      bind:value={bottomH}
      min={LIMITS.bottom.min}
      max={bottomMax}
      axis="y"
      invert
      label="Resize bottom panel"
      controls="ide-bottom"
    />
    <div class="pane" id="ide-bottom" data-testid="pane-bottom">{@render bottom()}</div>
  </div>
  <Splitter
    bind:value={rightW}
    min={LIMITS.right.min}
    max={rightMax}
    axis="x"
    invert
    label="Resize task panel"
    controls="ide-right"
  />
  <div class="pane" id="ide-right" data-testid="pane-right">{@render right()}</div>
</div>

<style>
  .ide-shell {
    display: grid;
    height: 100%;
    min-height: 0;
    padding: 12px 18px 18px 12px; /* extra right/bottom room for panel shadows */
  }
  .center-col {
    display: grid;
    min-width: 0;
    min-height: 0;
  }
  .pane {
    min-width: 0;
    min-height: 0;
    /* leave room for the 4px offset shadow inside the track */
    padding: 0 4px 4px 0;
  }
</style>
