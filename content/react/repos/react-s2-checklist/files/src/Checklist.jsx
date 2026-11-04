import { useState } from 'react';
import ChecklistItem from './ChecklistItem';
import ProgressBar from './ProgressBar';
import {
  FILTERS,
  INITIAL_ITEMS,
  addItem,
  clearDone,
  emptyMessage,
  moveItem,
  progress,
  removeItem,
  renameItem,
  toggleItem,
  visibleItems,
} from './checklist';

export default function Checklist({ initialItems = INITIAL_ITEMS }) {
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState('all');
  const [newTitle, setNewTitle] = useState('');

  const shown = visibleItems(items, filter);
  const stats = progress(items);

  function handleAdd(event) {
    event.preventDefault();
    const next = addItem(items, newTitle);
    if (next === items) return;
    setItems(next);
    setNewTitle('');
  }

  return (
    <section className="checklist">
      <h1>Release checklist</h1>
      <ProgressBar {...stats} />

      <form onSubmit={handleAdd}>
        <input
          aria-label="New item"
          placeholder="Add an item"
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
        />
        <button type="submit">Add</button>
      </form>

      <div role="group" aria-label="Filter">
        {FILTERS.map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
        <button disabled={stats.done === 0} onClick={() => setItems(clearDone(items))}>
          Clear done
        </button>
      </div>

      <ul className="items">
        {shown.map((item, index) => (
          <ChecklistItem
            key={index}
            item={item}
            canMove={filter === 'all'}
            isFirst={index === 0}
            isLast={index === shown.length - 1}
            onToggle={(id) => setItems(toggleItem(items, id))}
            onRename={(id, title) => setItems(renameItem(items, id, title))}
            onRemove={(id) => setItems(removeItem(items, id))}
            onMove={(id, delta) => setItems(moveItem(items, id, delta))}
          />
        ))}
      </ul>
      {shown.length === 0 && <p className="empty">{emptyMessage(filter)}</p>}
    </section>
  );
}
