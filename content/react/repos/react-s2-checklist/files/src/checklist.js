export const INITIAL_ITEMS = [
  { id: 1, title: 'Update the changelog', done: true },
  { id: 2, title: 'Run the test suite', done: false },
  { id: 3, title: 'Tag the release', done: false },
  { id: 4, title: 'Publish the notes', done: false },
];

export const FILTERS = ['all', 'open', 'done'];

const EMPTY_MESSAGES = {
  all: 'Nothing on the list yet.',
  open: 'Everything is done.',
  done: 'Nothing is done yet.',
};

export const emptyMessage = (filter) => EMPTY_MESSAGES[filter];

export function nextId(items) {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

/** The list with one more item, or the same list when the title is blank or already there. */
export function addItem(items, rawTitle) {
  const title = rawTitle.trim();
  if (title === '') return items;
  const taken = items.some((item) => item.title.toLowerCase() === title.toLowerCase());
  if (taken) return items;
  return [...items, { id: nextId(items), title, done: false }];
}

export const toggleItem = (items, id) => items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));

export const renameItem = (items, id, title) => items.map((item) => (item.id === id ? { ...item, title } : item));

export const removeItem = (items, id) => items.filter((item) => item.id !== id);

export const clearDone = (items) => items.filter((item) => !item.done);

/** Swaps an item with its neighbour: delta -1 moves it up, +1 down. */
export function moveItem(items, id, delta) {
  const from = items.findIndex((item) => item.id === id);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function visibleItems(items, filter) {
  if (filter === 'open') return items.filter((item) => !item.done);
  if (filter === 'done') return items.filter((item) => item.done);
  return items;
}

export function progress(items) {
  const done = items.filter((item) => item.done).length;
  const percent = items.length === 0 ? 0 : Math.round((done / items.length) * 100);
  return { done, total: items.length, percent };
}
