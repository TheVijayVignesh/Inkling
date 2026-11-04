import { deleteCard, moveCard } from '../state/actions';
import { useBoardDispatch } from '../state/BoardContext';

export default function Card({ card, position, size, leftId, rightId }) {
  const dispatch = useBoardDispatch();

  function move(toColumnId, toIndex) {
    dispatch(moveCard(card.id, toColumnId, toIndex));
  }

  return (
    <li className="card">
      <span>{card.title}</span>
      <button aria-label={`Move ${card.title} left`} disabled={!leftId} onClick={() => move(leftId, Infinity)}>
        ←
      </button>
      <button aria-label={`Move ${card.title} up`} disabled={position === 0} onClick={() => move(card.columnId, position - 1)}>
        ↑
      </button>
      <button aria-label={`Move ${card.title} down`} disabled={position === size - 1} onClick={() => move(card.columnId, position + 1)}>
        ↓
      </button>
      <button aria-label={`Move ${card.title} right`} disabled={!rightId} onClick={() => move(rightId, Infinity)}>
        →
      </button>
      <button aria-label={`Delete ${card.title}`} onClick={() => dispatch(deleteCard(card.id))}>
        ×
      </button>
    </li>
  );
}
