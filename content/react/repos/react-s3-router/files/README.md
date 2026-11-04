# router

A small in-memory router, written by hand, and an app that uses it: a home page, a projects list with a filter in the URL, a project page, a settings page, a not-found page, lazy-loaded pages and an error boundary around every page.

- `src/router/` is the router: URL matching, the history, `Routes`, `Link` and the error boundary.
- `src/pages/` has the pages; the project and settings pages are loaded lazily.
- `src/Layout.jsx` and `src/App.jsx` put them together.
