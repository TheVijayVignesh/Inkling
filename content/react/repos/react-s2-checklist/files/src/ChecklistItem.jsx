import { useState } from 'react';

const MAX_TITLE = 60;

export default function ChecklistItem({ item, canMove, isFirst, isLast, onToggle, onRename, onRemove, onMove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.title);

  function startEditing() {
    setDraft(item.title);
    setEditing(true);
  }

  function save() {
    const title = draft.trim();
    if (title !== '') onRename(item.id, title);
    setEditing(false);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') save();
    if (event.key === 'Escape') setEditing(false);
  }

  if (editing) {
    return (
      <li className="item editing">
        <input
          aria-label="Title"
          value={draft}
          maxLength={MAX_TITLE}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <span className="count">
          {draft.length}/{MAX_TITLE}
        </span>
        <button onClick={save}>Save</button>
        <button onClick={() => setEditing(false)}>Cancel</button>
      </li>
    );
  }

  return (
    <li className={item.done ? 'item done' : 'item'}>
      <label>
        <input type="checkbox" checked={item.done} onChange={() => onToggle(item.id)} />
        <span style={item.done ? { textDecoration: 'line-through' } : undefined}>{item.title}</span>
      </label>
      <button aria-label={`Move ${item.title} up`} disabled={!canMove || isFirst} onClick={() => onMove(item.id, -1)}>
        ↑
      </button>
      <button aria-label={`Move ${item.title} down`} disabled={!canMove || isLast} onClick={() => onMove(item.id, 1)}>
        ↓
      </button>
      <button aria-label={`Edit ${item.title}`} onClick={startEditing}>
        Edit
      </button>
      <button aria-label={`Delete ${item.title}`} onClick={() => onRemove(item.id)}>
        Delete
      </button>
    </li>
  );
}
