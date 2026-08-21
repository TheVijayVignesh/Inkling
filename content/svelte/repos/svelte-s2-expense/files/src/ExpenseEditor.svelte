<script>
  let { entry = { label: "", amount: 0, category: "travel" }, onsave = () => {} } = $props();
  let draft = $state({ ...entry });
  let taxRate = $state(0.08);
  let saveMessage = $state("");
  let tax = $derived(draft.amount * taxRate);
  let total = $derived(draft.amount - tax);
  let valid = $derived(draft.label.trim().length > 0 && Number.isFinite(draft.amount) && draft.amount >= 0);

  function save() {
    if (valid) {
      onsave({ ...draft, amount: Number(draft.amount) });
      saveMessage = `Saved ${draft.label.trim()} for review.`;
    }
  }
  function chooseCategory(event) {
    draft.category = event.currentTarget.value;
  }
</script>

<section aria-label="Expense">
  <h1>Expense report</h1>
  <p>Enter one reimbursable item for review.</p>
  <label>Description <input aria-label="Description" bind:value={draft.label} /></label>
  <label>Amount <input aria-label="Amount" type="number" min="0" step="0.01" bind:value={draft.amount} /></label>
  <label>Category
    <select aria-label="Category" value={draft.category} onchange={chooseCategory}>
      <option value="travel">Travel</option><option value="meals">Meals</option><option value="supplies">Supplies</option>
    </select>
  </label>
  <p>Tax: {tax.toFixed(2)}</p>
  <p>Total: {total.toFixed(2)}</p>
  {#if !valid}<p role="alert">Enter a description and non-negative amount.</p>{/if}
  <button type="button" onclick={save} disabled={!valid}>Save expense</button>
  {#if saveMessage}<p role="status">{saveMessage}</p>{/if}
</section>

<style>
  section { max-width: 34rem; margin: 2rem auto; }
  h1 { margin-bottom: .25rem; }
  input, select { padding: .35rem; }
  [role="alert"] { color: #8b1d1d; }
  label { display: block; margin: .8rem 0; }
  input, select { margin-left: .5rem; }
  input { max-width: 16rem; }
  p { line-height: 1.4; }
  button { margin-top: .5rem; }
  button:disabled { opacity: .55; }
  label { line-height: 1.5; }
  section > p { font-variant-numeric: tabular-nums; }
  section > button { padding: .45rem .8rem; }
  @media (prefers-reduced-motion: reduce) {
    * { scroll-behavior: auto; }
  }
  input[type="number"] { font-variant-numeric: tabular-nums; }
  @media (max-width: 36rem) {
    section { margin: 1rem; }
    input, select { display: block; margin: .25rem 0; }
  }

</style>
