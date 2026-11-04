import { formatMoney, lineTotal } from './pricing';

export default function CartLine({ line, dispatch }) {
  return (
    <li className="cart-line">
      <span className="name">{line.name}</span>
      <span className="each">{formatMoney(line.price)} each</span>
      <button aria-label={`Decrease ${line.name}`} onClick={() => dispatch({ type: 'decrement', id: line.id })}>
        −
      </button>
      <span className="qty">× {line.qty}</span>
      <button aria-label={`Increase ${line.name}`} onClick={() => dispatch({ type: 'increment', id: line.id })}>
        +
      </button>
      <span className="total">{formatMoney(lineTotal(line))}</span>
      <button aria-label={`Remove ${line.name}`} onClick={() => dispatch({ type: 'remove', id: line.id })}>
        Remove
      </button>
    </li>
  );
}
