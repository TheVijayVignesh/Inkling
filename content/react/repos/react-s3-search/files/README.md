# search

A book search page: type to search a small catalogue, three results per page, matches highlighted. The query is debounced, requests are cancelled when a newer one replaces them, and the API is a fake that logs every request.

- `src/api/` is the fake API and its data.
- `src/hooks/` has the debounce hook and the search hook.
- `src/components/` is the UI and `src/lib/highlight.js` splits a title around a match.
