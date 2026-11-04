import { useBoardState } from '../state/BoardContext';
import { totals } from '../state/selectors';

export default function Summary() {
  const { total, perColumn } = totals(useBoardState());

  return (
    <p className="summary" role="status">
      {total} cards: {perColumn.map((column) => `${column.title} ${column.count}`).join(', ')}
    </p>
  );
}
