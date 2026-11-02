import { useState } from 'react';
import { addCard } from '../state/actions';
import { useBoardDispatch } from '../state/BoardContext';

export default function AddCardForm({ columnId, columnTitle, disabled }) {
  const dispatch = useBoardDispatch();
  const [title, setTitle] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    dispatch(addCard(columnId, title));
    setTitle('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        aria-label={`New card in ${columnTitle}`}
        placeholder={disabled ? 'Column is full' : 'Add a card'}
        value={title}
        disabled={disabled}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" disabled={disabled}>
        Add
      </button>
    </form>
  );
}
