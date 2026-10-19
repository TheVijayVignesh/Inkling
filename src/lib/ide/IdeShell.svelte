<script module lang="ts">
  export type PaneId = 'left' | 'center' | 'right' | 'bottom';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import Splitter from '../ui/Splitter.svelte';
  import { LIMITS, SPLIT, MIN_CENTER_W, MIN_CENTER_H, autoBottom, fitSizes, loadLayout, saveSizes, type BottomWant } from './layout';

  interface Props {
    left: Snippet;
    center: Snippet;
    right: Snippet;
    bottom: Snippet;
    /** Name of the right pane in the narrow tab strip ("Task", "Issue"). */
    rightLabel?: string;
    /** Narrow screens show one pane at a time; this is the one shown. */
    tab?: PaneId;
    /** True when the window is too narrow for three columns (single pane with a tab strip). */
    narrow?: boolean;
    /** What the bottom pane shows: until the user sizes it, a console ('tall') opens taller than the other tabs. */
    bottomWants?: BottomWant;
  }

  let { left, center, right, bottom, rightLabel = 'Task', tab = $bindable('center'), narrow = $bindable(false), bottomWants = 'normal' }: Props = $props();

  // Columns: left | split | center column | split | right. The bottom pane sits under the center column only.
  // Below this the columns can't fit (160 + 220 + 280 + gutters), so panes become tabs.
  const small = new MediaQuery('max-width: 799px');
  const compact = $derived(small.current);
  $effect(() => {
    narrow = compact;
  });

  // What the user wants is kept as-is and saved; the grid gets those sizes shrunk to fit the window, so a visit in a
  // small window never shrinks the layout for good.
  // The bottom height follows the window and the open tab until the user drags the splitter; only then is it saved.
  const initial = loadLayout();
  let wanted = $state({ left: initial.sizes.left, right: initial.sizes.right, bottom: initial.sizes.bottom });
  let bottomAuto = $state(initial.bottomAuto);

  let shellW = $state(0);
  let shellH = $state(0);
  const fit = $derived(
    fitSizes({ ...wanted, bottom: bottomAuto ? autoBottom(shellH, bottomWants) : wanted.bottom }, { width: shellW, height: shellH }),
  );

  $effect(() => {
    saveSizes({ left: wanted.left, right: wanted.right, bottom: wanted.bottom }, undefined, bottomAuto);
  });

  const tabs = $derived<{ id: PaneId; label: string }[]>([
    { id: 'left', label: 'Files' },
    { id: 'center', label: 'Code' },
    { id: 'right', label: rightLabel },
    { id: 'bottom', label: 'Tools' },
  ]);
  let tabEls: HTMLButtonElement[] = [];

  async function onTabKey(e: KeyboardEvent, i: number) {
    const n = tabs.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to === -1) return;
    e.preventDefault();
    tab = tabs[to].id;
    await tick();
    tabEls[to]?.focus();
  }

  const shown = (id: PaneId) => !compact || tab === id;
  const paneAria = (id: PaneId) => (compact ? { role: 'tabpanel' as const, 'aria-labelledby': `ide-tab-${id}` } : {});
</script>

<div
  class="ide-shell"
  class:narrow={compact}
  bind:clientWidth={shellW}
  bind:clientHeight={shellH}
  style:grid-template-columns={compact ? undefined : `${fit.sizes.left}px ${SPLIT}px minmax(${MIN_CENTER_W}px, 1fr) ${SPLIT}px ${fit.sizes.right}px`}
>
  {#if compact}
    <div class="narrow-tabs" role="tablist" aria-label="Study panes">
      {#each tabs as t, i (t.id)}
        <button
          type="button"
          role="tab"
          id="ide-tab-{t.id}"
          aria-selected={tab === t.id}
          aria-controls="ide-{t.id}"
          tabindex={tab === t.id ? 0 : -1}
          bind:this={tabEls[i]}
          onclick={() => (tab = t.id)}
          onkeydown={(e) => onTabKey(e, i)}>{t.label}</button
        >
      {/each}
    </div>
  {/if}
  <div class="pane" id="ide-left" data-testid="pane-left" hidden={!shown('left')} {...paneAria('left')}>{@render left()}</div>
  {#if !compact}
    <Splitter
      bind:value={() => fit.sizes.left, (v) => (wanted.left = v)}
      min={LIMITS.left.min}
      max={fit.max.left}
      axis="x"
      label="Resize file tree"
      controls="ide-left"
    />
  {/if}
  <div class="center-col" style:grid-template-rows={compact ? undefined : `minmax(${MIN_CENTER_H}px, 1fr) ${SPLIT}px ${fit.sizes.bottom}px`}>
    <div class="pane" id="ide-center" data-testid="pane-center" hidden={!shown('center')} {...paneAria('center')}>{@render center()}</div>
    {#if !compact}
      <Splitter
        bind:value={
          () => fit.sizes.bottom,
          (v) => {
            wanted.bottom = v;
            bottomAuto = false;
          }
        }
        min={LIMITS.bottom.min}
        max={fit.max.bottom}
        axis="y"
        invert
        label="Resize bottom panel"
        controls="ide-bottom"
      />
    {/if}
    <div class="pane" id="ide-bottom" data-testid="pane-bottom" hidden={!shown('bottom')} {...paneAria('bottom')}>{@render bottom()}</div>
  </div>
  {#if !compact}
    <Splitter
      bind:value={() => fit.sizes.right, (v) => (wanted.right = v)}
      min={LIMITS.right.min}
      max={fit.max.right}
      axis="x"
      invert
      label="Resize task panel"
      controls="ide-right"
    />
  {/if}
  <div class="pane" id="ide-right" data-testid="pane-right" hidden={!shown('right')} {...paneAria('right')}>{@render right()}</div>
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
  /* Narrow: one column, a tab strip, and the panes stacked in one cell (only the chosen one is shown). */
  .narrow {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    padding: 8px 12px 14px 8px;
  }
  .narrow .center-col {
    display: contents;
  }
  .narrow .pane {
    grid-area: 2 / 1;
  }
  .narrow-tabs {
    grid-area: 1 / 1;
    display: flex;
    gap: 4px;
    margin-bottom: 8px;
    padding-right: 4px;
    border-bottom: var(--border-thin) solid var(--ink);
  }
  .narrow-tabs button {
    flex: 1;
    min-height: 40px;
    font: inherit;
    font-family: var(--font-ui);
    font-weight: 700;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    padding: 4px 8px;
    cursor: pointer;
  }
  .narrow-tabs button:hover:not([aria-selected='true']) {
    background: var(--locked);
  }
  .narrow-tabs button[aria-selected='true'] {
    color: var(--on-fill);
    background: var(--reward);
  }
  .pane[hidden] {
    display: none;
  }
  .pane {
    min-width: 0;
    min-height: 0;
    /* leave room for the 4px offset shadow inside the track */
    padding: 0 4px 4px 0;
  }
</style>
