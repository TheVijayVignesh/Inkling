import { useReducer } from 'react';
import CartLine from './CartLine';
import { cartReducer, createInitialState } from './cartReducer';
import { formatMoney, itemCount, summarize } from './pricing';
import { PRODUCTS } from './products';

export default function Cart() {
  const [state, dispatch] = useReducer(cartReducer, undefined, createInitialState);
  const { lines, history } = state;
  const { subtotal, shipping, total } = summarize(lines);

  return (
    <main className="shop">
      <section aria-label="Shop">
        <h1>Tea shop</h1>
        <ul>
          {PRODUCTS.map((product) => (
            <li key={product.id}>
              {product.name} {formatMoney(product.price)}{' '}
              <button onClick={() => dispatch({ type: 'add', product })}>Add {product.name}</button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Cart">
        <h2>Cart ({itemCount(lines)})</h2>
        {lines.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          <ul>
            {lines.map((line) => (
              <CartLine key={line.id} line={line} dispatch={dispatch} />
            ))}
          </ul>
        )}
        <dl>
          <dt>Subtotal</dt>
          <dd>{formatMoney(subtotal)}</dd>
          <dt>Shipping</dt>
          <dd>{shipping === 0 ? 'Free' : formatMoney(shipping)}</dd>
          <dt>Total</dt>
          <dd>{formatMoney(total)}</dd>
        </dl>
        <button disabled={history.length === 0} onClick={() => dispatch({ type: 'undo' })}>
          Undo
        </button>
        <button disabled={lines.length === 0} onClick={() => dispatch({ type: 'clear' })}>
          Clear cart
        </button>
      </section>
    </main>
  );
}
