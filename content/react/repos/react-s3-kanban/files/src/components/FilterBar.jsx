import { changeFilter } from '../state/actions';
import { useBoardDispatch, useBoardState } from '../state/BoardContext';

export default function FilterBar() {
  const { filter } = useBoardState();
  const dispatch = useBoardDispatch();

  return (
    <label>
      Filter{' '}
      <input
        aria-label="Filter cards"
        value={filter}
        placeholder="Search titles"
        onChange={(event) => dispatch(changeFilter(event.target.value))}
      />
    </label>
  );
}
