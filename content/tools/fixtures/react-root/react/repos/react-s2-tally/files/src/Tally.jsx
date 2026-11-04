import { useState } from 'react';
import { total } from './total';

export default function Tally({ start = [] }) {
  const [items, setItems] = useState(start);
  function add() {
    items.push(items.length + 1);
    setItems(items);
  }
  return (
    <div>
      <p>Total: {total(items)}</p>
      <button onClick={add}>More</button>
    </div>
  );
}
