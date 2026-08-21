<script>
  let { value = $bindable(1), max = 8 } = $props();
  let field = $state();
  let canDecrease = $derived(value > 1);
  let canIncrease = $derived(value < max);
  function focusField() { field?.focus(); }
</script>

<div class="quantity">
  <label for="quantity">Quantity</label>
  <button disabled={!canDecrease} onclick={() => value -= 1}>−</button>
  <input id="quantity" bind:this={field} bind:value type="number" min="1" max={max} />
  <button disabled={!canIncrease} onclick={() => value += 1}>+</button>
  <button class="focus" onclick={focusField}>Edit quantity</button>
</div>
<p>Choose from one to {max} items.</p>

<style>
  .quantity { display: flex; align-items: center; gap: 0.5rem; }
  input { width: 4rem; text-align: center; }
  button { min-width: 2rem; }
  button:disabled { opacity: 0.5; }
  .focus { margin-left: auto; }
  label { font-weight: 600; }
  p { color: #555; }
  button:focus-visible { outline: 2px solid currentColor; }
  button:disabled { cursor: not-allowed; }
  button:not(:disabled) { transition: opacity 120ms ease; }
  h2 { line-height: 1.3; }
  p { line-height: 1.5; }
  small { font-size: 0.875rem; }
  [aria-label] { box-sizing: border-box; }
  li { align-items: center; }
  section { box-sizing: border-box; }
  header { align-items: baseline; }
  footer { padding-block: 0.5rem; }
  input:focus-visible { outline: 2px solid currentColor; }
  dd { font-variant-numeric: tabular-nums; }
  strong { padding-block-start: 0.5rem; }
  .focus:focus-visible { outline-offset: 2px; }
  [role="status"] { padding: 0.5rem; }
</style>
