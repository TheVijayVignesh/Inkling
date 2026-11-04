import { CATALOG } from './catalog';

export const PAGE_SIZE = 3;
export const SORTS = { catalog: 'Catalogue order', newest: 'Newest first', oldest: 'Oldest first', title: 'Title A–Z' };
const LATENCY_MS = 60;

function abortError() {
  return Object.assign(new Error('The request was aborted'), { name: 'AbortError' });
}

function sortBooks(books, sort) {
  if (sort === 'newest') return [...books].sort((a, b) => b.year - a.year);
  if (sort === 'oldest') return [...books].sort((a, b) => a.year - b.year);
  if (sort === 'title') return [...books].sort((a, b) => a.title.localeCompare(b.title));
  return books;
}

/**
 * A stand-in for GET /books?q=...&page=...: matches title or author, three per page, answers after a short delay.
 * Like fetch, it rejects with an AbortError when the signal fires. It prints each request so a run can be read.
 */
export function searchBooks(query, page, { signal, sort = 'catalog' } = {}) {
  console.log(`GET /books?q=${query}&page=${page}${sort === 'catalog' ? '' : `&sort=${sort}`}`);
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());

    const onAbort = () => {
      clearTimeout(timer);
      console.log(`abort ${query}`);
      reject(abortError());
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      if (/[<>]/.test(query)) return reject(new Error('Invalid characters in the query'));
      const needle = query.toLowerCase();
      const matches = CATALOG.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(needle));
      const ordered = sortBooks(matches, sort);
      const start = (page - 1) * PAGE_SIZE;
      resolve({
        items: ordered.slice(start, start + PAGE_SIZE),
        total: matches.length,
        pages: Math.ceil(matches.length / PAGE_SIZE),
      });
    }, LATENCY_MS);

    signal?.addEventListener('abort', onAbort);
  });
}
