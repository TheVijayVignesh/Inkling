export default function StatusLine({ status, query, count, page, pages, error }) {
  let message;
  if (status === 'idle') message = 'Type to search the catalogue.';
  else if (status === 'loading') message = 'Searching…';
  else if (status === 'error') message = `Search failed: ${error}`;
  else if (count === 0) message = `No books match "${query}".`;
  else message = `Page ${page} of ${pages} for "${query}"`;

  return (
    <p role="status" aria-live="polite">
      {message}
    </p>
  );
}
