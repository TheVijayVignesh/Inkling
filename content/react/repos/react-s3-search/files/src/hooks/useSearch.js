import { useEffect, useState } from 'react';
import { searchBooks } from '../api/searchApi';

const IDLE = { status: 'idle', items: [], pages: 0, error: null };

/** Searches for `query` on `page`, in the given sort order: { status: 'idle' | 'loading' | 'ready' | 'error', items, pages, error }. */
export function useSearch(query, page, sort) {
  const [state, setState] = useState(IDLE);

  useEffect(() => {
    const term = query.trim();
    if (term === '') {
      setState(IDLE);
      return undefined;
    }

    // A newer search replaces this one: the cleanup aborts it, and its rejection is not an error.
    const controller = new AbortController();
    setState((current) => ({ ...current, status: 'loading', error: null }));
    searchBooks(term, page, { signal: controller.signal, sort }).then(
      (result) => setState({ status: 'ready', items: result.items, pages: result.pages, error: null }),
      (error) => {
        if (error.name !== 'AbortError') setState({ status: 'error', items: [], pages: 0, error: error.message });
      },
    );
    return () => controller.abort();
  }, [query, page, sort]);

  return state;
}
