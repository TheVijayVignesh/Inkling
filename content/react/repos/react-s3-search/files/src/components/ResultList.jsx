import ResultItem from './ResultItem';

export default function ResultList({ items, query }) {
  if (items.length === 0) return null;

  return (
    <ul aria-label="Results">
      {items.map((book) => (
        <ResultItem key={book.id} book={book} query={query} />
      ))}
    </ul>
  );
}
