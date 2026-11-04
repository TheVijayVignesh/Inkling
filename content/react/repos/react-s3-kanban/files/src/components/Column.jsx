import { clearColumn } from '../state/actions';
import { useBoardDispatch, useBoardState } from '../state/BoardContext';
import { canAccept, visibleCards } from '../state/selectors';
import AddCardForm from './AddCardForm';
import Card from './Card';

export default function Column({ columnId }) {
  const state = useBoardState();
  const dispatch = useBoardDispatch();
  const column = state.columns[columnId];
  const index = state.columnOrder.indexOf(columnId);
  const leftId = state.columnOrder[index - 1] ?? null;
  const rightId = state.columnOrder[index + 1] ?? null;
  const cards = visibleCards(state, columnId);

  return (
    <section className="column" aria-label={column.title}>
      <h2>
        {column.title}{' '}
        <span className="count">
          {column.cardIds.length}
          {column.limit !== null && `/${column.limit}`}
        </span>
      </h2>
      <ul>
        {cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            position={column.cardIds.indexOf(card.id)}
            size={column.cardIds.length}
            leftId={leftId}
            rightId={rightId}
          />
        ))}
      </ul>
      {column.clearable && (
        <button disabled={column.cardIds.length === 0} onClick={() => dispatch(clearColumn(columnId))}>
          Clear {column.title}
        </button>
      )}
      <AddCardForm columnId={columnId} columnTitle={column.title} disabled={!canAccept(state, columnId)} />
    </section>
  );
}
