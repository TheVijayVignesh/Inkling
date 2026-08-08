const BOOKS = [
  { id: 'b-3', title: 'Eloquent JavaScript', shelf: 'A2' },
  { id: 'b-5', title: 'The Pragmatic Programmer', shelf: 'A4' },
  { id: 'b-7', title: 'Refactoring', shelf: 'B1' },
  { id: 'b-9', title: 'Working Effectively with Legacy Code', shelf: 'B3' },
];

export function createCatalog(books = BOOKS) {
  const byId = new Map(books.map((b) => [b.id, b]));
  return {
    find(id) {
      const book = byId.get(id);
      if (!book) throw new Error(`No such book: ${id}`);
      return book;
    },
    all: () => [...byId.values()],
  };
}
