import { useBoardState } from '../state/BoardContext';
import Column from './Column';

export default function Board() {
  const { columnOrder } = useBoardState();

  return (
    <div className="board">
      {columnOrder.map((columnId) => (
        <Column key={columnId} columnId={columnId} />
      ))}
    </div>
  );
}
