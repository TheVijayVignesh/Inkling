# theme

A small reading-list page with a theme and a density setting that every part of the page can read. While we look for needless re-renders, each component prints a line when it renders (see `src/debug.js`).

- `src/main.jsx` mounts the app.
- `src/App.jsx` composes the page.
- `src/PreferencesContext.jsx` holds the settings and shares them.
- `src/Header.jsx`, `src/Sidebar.jsx`, `src/Article.jsx` read the settings; `src/Footer.jsx` does not.
- `src/palettes.js` has the colours and spacing per setting.
