<script>
  let { lines = [], feeRate = 0.08 } = $props();
  let subtotal = $derived.by(() => {
    let cents = 0;
    for (const line of lines) cents += line.unitCents * line.quantity;
    return cents;
  });
  let fee = $derived(Math.round(subtotal * feeRate));
  let total = $derived(subtotal + fee);
</script>

<section aria-label="Order summary">
  <h2>Summary</h2>
  <ul>
    {#each lines as line (line.sku)}
      <li>{line.label}: {line.quantity} × {line.unitCents}</li>
    {/each}
  </ul>
  <p>Subtotal: {subtotal}</p>
  <p>Service fee: {fee}</p>
  <strong>Total: {total}</strong>
</section>

<style>
  section { max-width: 32rem; }
  ul { padding-left: 1.25rem; }
  li { margin: 0.25rem 0; }
  p { display: flex; justify-content: space-between; }
  strong { display: block; border-top: 1px solid; }
  h2 { font-size: 1.2rem; }
  section[aria-label] { padding: 1rem; }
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
