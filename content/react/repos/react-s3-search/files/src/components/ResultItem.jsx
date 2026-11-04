import { useState } from 'react';
import { highlight } from '../lib/highlight';
import BookDetail from './BookDetail';

export default function ResultItem({ book, query }) {
  const [open, setOpen] = useState(false);

  return (
    <li>
      <strong>
        {highlight(book.title, query).map((part, index) =>
          part.match ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
        )}
      </strong>{' '}
      <span>
        {book.author}, {book.year}
      </span>{' '}
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide' : 'Details'}
      </button>
      {open && <BookDetail book={book} />}
    </li>
  );
}
