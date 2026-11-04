import { useCallback, useState } from 'react';

const LIMIT = 4;

/** The last few distinct searches, newest first. */
export function useRecentSearches() {
  const [recent, setRecent] = useState([]);

  const remember = useCallback((term) => {
    const clean = term.trim();
    if (clean === '') return;
    setRecent((current) => [clean, ...current.filter((old) => old.toLowerCase() !== clean.toLowerCase())].slice(0, LIMIT));
  }, []);

  return { recent, remember };
}
