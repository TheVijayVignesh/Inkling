// Inkling's own driver, not upstream code. A search box debounces what the user types before searching, shows
// "Searching…" while a search is pending, and has a Stop button that cancels the pending search. The delay is long
// (8 s) on purpose: the run must show the state right after Stop, long before the timer would have fired.
import React, { useState } from 'react';
// Imported from its own file: src/index.ts re-exports type-only names with a plain `export { … }`, which a
// per-file transform may not be able to drop.
import useDebounce from './src/useDebounce';

export default function SearchBox() {
  const [text, setText] = useState('');
  const [query, { cancel, isPending }] = useDebounce(text, 8000);

  return (
    <main>
      <input id="q" value={text} onChange={(e) => setText(e.target.value)} />
      <button id="stop" onClick={() => cancel()}>
        Stop
      </button>
      <p>Results for: {query === '' ? '(nothing yet)' : query}</p>
      <p>{isPending() ? 'Searching…' : 'Idle'}</p>
    </main>
  );
}
