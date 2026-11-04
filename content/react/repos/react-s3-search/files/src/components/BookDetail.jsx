const THIS_YEAR = 2026;

/** The extra lines under a result: how old the book is and who wrote it. */
export default function BookDetail({ book }) {
  const age = THIS_YEAR - book.year;
  return (
    <dl>
      <dt>Author</dt>
      <dd>{book.author}</dd>
      <dt>Published</dt>
      <dd>
        {book.year} ({age} years ago)
      </dd>
    </dl>
  );
}
