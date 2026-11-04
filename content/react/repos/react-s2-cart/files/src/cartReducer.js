import { PRODUCTS } from './products';

const MAX_HISTORY = 20;

export function createInitialState() {
  const tea = PRODUCTS[0];
  return { lines: [{ ...tea, qty: 2 }], history: [] };
}

/** Every change goes through here, so every change can be undone. */
function commit(state, lines) {
  return { lines, history: [...state.history, state.lines].slice(-MAX_HISTORY) };
}

function changeQty(state, id, delta) {
  const lines = state.lines
    .map((line) => {
      if (line.id !== id) return line;
      line.qty += delta;
      return line;
    })
    .filter((line) => line.qty > 0);
  return commit(state, lines);
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const exists = state.lines.some((line) => line.id === action.product.id);
      if (exists) return changeQty(state, action.product.id, 1);
      return commit(state, [...state.lines, { ...action.product, qty: 1 }]);
    }
    case 'increment':
      return changeQty(state, action.id, 1);
    case 'decrement':
      return changeQty(state, action.id, -1);
    case 'remove':
      return commit(state, state.lines.filter((line) => line.id !== action.id));
    case 'clear':
      return state.lines.length === 0 ? state : commit(state, []);
    case 'undo': {
      if (state.history.length === 0) return state;
      const lines = state.history[state.history.length - 1];
      return { lines, history: state.history.slice(0, -1) };
    }
    default:
      throw new Error(`Unknown cart action: ${action.type}`);
  }
}
