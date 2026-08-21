<script>
  let { items = [], currency = "USD", onremove = () => {}, oncheckout = () => {} } = $props();
  let coupon = $state("");
  let applied = $state(false);
  let subtotal = $derived(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  let discount = $derived(applied ? subtotal * 0.1 : 0);
  let total = $derived(Math.max(0, subtotal - discount));
  let itemCount = $derived(items.reduce((sum, item) => sum + item.quantity, 0));

  function applyCoupon() {
    applied = coupon.toUpperCase() === "SAVE10";
  }

  function remove(itemId) {
    onremove(String(itemId));
  }

  function checkout() {
    if (items.length) oncheckout({ total, currency, itemCount });
  }
</script>

<section aria-label="Checkout">
  <h1>Cart</h1>
  <p>Review quantities before placing an order.</p>
  {#if items.length}
    <ul>
      {#each items as item (item.id)}
        <li>
          <span>{item.name} × {item.quantity}</span>
          <span>{currency} {(item.price * item.quantity).toFixed(2)}</span>
          <button aria-label="Remove {item.name}" onclick={() => remove(item.id)}>Remove</button>
        </li>
      {/each}
    </ul>
    <label>Coupon <input aria-label="Coupon" bind:value={coupon} /></label>
    <button aria-label="Apply coupon" onclick={applyCoupon}>Apply</button>
    {#if applied}<p>Discount applied</p>{/if}
    <p>Items: {itemCount}</p>
    <p>Subtotal: {currency} {subtotal.toFixed(2)}</p>
    <p>Total: {currency} {total.toFixed(2)}</p>
    <button onclick={checkout}>Place order</button>
  {:else}
    <p>Your cart is empty.</p>
  {/if}
</section>

<style>
  section { max-width: 42rem; margin: 2rem auto; }
  h1 { margin-bottom: .25rem; }
  button + button { margin-left: .5rem; }
  input { border: 1px solid #888; padding: .35rem; }
  ul { padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 1fr auto auto; gap: 1rem; padding: .75rem 0; }
  label { display: block; margin: 1rem 0; }
  button { cursor: pointer; }
  input { max-width: 12rem; }
  p { line-height: 1.4; }
  li span:nth-child(2) { font-variant-numeric: tabular-nums; }
</style>
