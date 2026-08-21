const books = new Map([
  ["b1", { id: "b1", title: "North Window", available: true }],
  ["b2", { id: "b2", title: "Small Rivers", available: false }],
  ["b3", { id: "b3", title: "Signal Garden", available: true }],
]);

export function getBook(id) {
  return books.get(id);
}

export function markUnavailable(id) {
  const book = books.get(id);
  if (!book) return undefined;
  book.available = false;
  return book;
}

export function markAvailable(id) {
  const book = books.get(id);
  if (!book) return undefined;
  book.available = true;
  return book;
}

export function bookList() {
  return [...books.values()].map((book) => ({ ...book }));
}
