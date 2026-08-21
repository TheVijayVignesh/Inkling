<script>
  let { invoice, currency = "USD", onopen } = $props();
  const label = invoice.customer;
  function openInvoice() {
    onopen?.(invoice.id);
  }
</script>

<article class="invoice" data-state={invoice.state}>
  <header>
    <h2>{label}</h2>
    <span>{invoice.reference}</span>
  </header>
  <dl>
    <div><dt>Subtotal</dt><dd>{currency} {invoice.subtotal}</dd></div>
    <div><dt>Tax</dt><dd>{currency} {invoice.tax}</dd></div>
    <div><dt>Total</dt><dd>{currency} {invoice.total}</dd></div>
  </dl>
  <p class:overdue={invoice.state === "overdue"}>
    {invoice.stateLabel}
  </p>
  <button type="button" onclick={openInvoice}>Open invoice</button>
</article>

<style>
  .invoice { border: 1px solid #bbb; padding: 1rem; }
  header { display: flex; justify-content: space-between; }
  dl { margin: 1rem 0; }
  dl div { display: flex; justify-content: space-between; }
  dt { color: #555; }
  dd { margin: 0; }
  .overdue { color: #a22; }
  button { cursor: pointer; }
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
