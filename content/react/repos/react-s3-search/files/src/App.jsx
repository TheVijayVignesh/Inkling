import { useEffect, useState } from 'react';
import Pagination from './components/Pagination';
import RecentSearches from './components/RecentSearches';
import ResultList from './components/ResultList';
import SearchBox from './components/SearchBox';
import SortSelect from './components/SortSelect';
import StatusLine from './components/StatusLine';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useRecentSearches } from './hooks/useRecentSearches';
import { useSearch } from './hooks/useSearch';

export default function App({ debounceMs = 250 }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('catalog');
  const debouncedQuery = useDebouncedValue(query, debounceMs);
  const { status, items, pages, error } = useSearch(debouncedQuery, page, sort);
  const { recent, remember } = useRecentSearches();

  useEffect(() => {
    remember(debouncedQuery);
  }, [debouncedQuery, remember]);

  return (
    <main>
      <h1>Book search</h1>
      <SearchBox value={query} onChange={setQuery} />
      <SortSelect value={sort} onChange={(value) => { setSort(value); setPage(1); }} />
      <RecentSearches terms={recent} onPick={(term) => { setQuery(term); setPage(1); }} />
      <StatusLine status={status} query={debouncedQuery} count={items.length} page={page} pages={pages} error={error} />
      <ResultList items={items} query={debouncedQuery} />
      <Pagination page={page} pages={pages} onChange={setPage} />
    </main>
  );
}
