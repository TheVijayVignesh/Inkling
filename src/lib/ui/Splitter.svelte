<script lang="ts">
  // Pane resize handle: WAI-ARIA window splitter (focusable separator).
  // value is the size in px of the pane named by `controls`.
  interface Props {
    value: number;
    min: number;
    max: number;
    /** 'x' = vertical bar dragged left/right; 'y' = horizontal bar dragged up/down. */
    axis: 'x' | 'y';
    /** Set when the controlled pane grows as the pointer moves left/up. */
    invert?: boolean;
    label: string;
    controls: string;
    step?: number;
  }

  let { value = $bindable(), min, max, axis, invert = false, label, controls, step = 16 }: Props = $props();

  let dragging = $state(false);
  let startPos = 0;
  let startValue = 0;

  const clamp = (v: number) => Math.round(Math.max(min, Math.min(max, v)));

  function onpointerdown(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus({ focusVisible: false } as FocusOptions);
    dragging = true;
    startPos = axis === 'x' ? e.clientX : e.clientY;
    startValue = value;
  }

  function onpointermove(e: PointerEvent) {
    if (!dragging) return;
    const delta = (axis === 'x' ? e.clientX : e.clientY) - startPos;
    value = clamp(startValue + (invert ? -delta : delta));
  }

  function stop() {
    dragging = false;
  }

  function onkeydown(e: KeyboardEvent) {
    const amount = e.shiftKey ? step * 4 : step;
    const [less, more] = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    let next: number | null = null;
    if (e.key === less) next = value + (invert ? amount : -amount);
    else if (e.key === more) next = value + (invert ? -amount : amount);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    value = clamp(next);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="splitter {axis}"
  class:dragging
  role="separator"
  tabindex="0"
  aria-label={label}
  aria-controls={controls}
  aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
  aria-valuenow={value}
  aria-valuemin={min}
  aria-valuemax={max}
  {onpointerdown}
  {onpointermove}
  onpointerup={stop}
  onpointercancel={stop}
  onlostpointercapture={stop}
  {onkeydown}
>
  <span class="grip" aria-hidden="true"></span>
</div>

<style>
  .splitter {
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
    user-select: none;
    border-radius: var(--radius);
  }
  .x {
    cursor: col-resize;
    width: 100%;
    height: 100%;
  }
  .y {
    cursor: row-resize;
    width: 100%;
    height: 100%;
  }
  .grip {
    background: var(--ink);
    border-radius: 2px;
  }
  .x .grip {
    width: 4px;
    height: 40px;
  }
  .y .grip {
    width: 40px;
    height: 4px;
  }
  .splitter:hover .grip,
  .dragging .grip,
  .splitter:focus-visible .grip {
    background: var(--ink);
    outline: 2px solid var(--panel);
  }
  .x:hover .grip,
  .x.dragging .grip,
  .x:focus-visible .grip {
    height: 64px;
  }
  .y:hover .grip,
  .y.dragging .grip,
  .y:focus-visible .grip {
    width: 64px;
  }
  .splitter:focus-visible {
    outline-offset: -1px;
  }
</style>
