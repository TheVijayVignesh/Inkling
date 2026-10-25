// Chapters and the Stage 1 concept order of the py track (see content/js/src/chapters.mjs for the shape).
// A new concept: { id: 'py-name', chapter: 0, title: 'Title', new: true, lesson: { mentalModel, snippet, gotcha } }.
// Python: examples run on Pyodide (CPython 3.14); fence ```python; code <= 14 lines per part.
// WP-PY-01 wrote Chapters 0 and 1; later writers append their chapter row to `chapters` and their concept rows (in order) to `concepts`.
export const chapters = [
  { n: 0, title: 'First steps', blurb: 'For someone who has never programmed: run code, print, store values, decide, repeat, and read input.' },
];
export const concepts = [
  { id: 'py-run', chapter: 0, new: true, title: 'Running Python and print', prerequisites: [] },
  { id: 'py-variables', chapter: 0, new: true, title: 'Variables, types and numbers', prerequisites: ['py-run'] },
  { id: 'py-strings-intro', chapter: 0, new: true, title: 'Strings and f-strings', prerequisites: ['py-variables'] },
  { id: 'py-conditionals', chapter: 0, new: true, title: 'Booleans and conditionals', prerequisites: ['py-variables'] },
  { id: 'py-loops', chapter: 0, new: true, title: 'Loops', prerequisites: ['py-conditionals'] },
  { id: 'py-functions', chapter: 0, new: true, title: 'Functions', prerequisites: ['py-loops'] },
  { id: 'py-lists-dicts', chapter: 0, new: true, title: 'Lists, tuples, dicts and sets', prerequisites: ['py-loops'] },
  { id: 'py-input', chapter: 0, new: true, title: 'Reading input and files', prerequisites: ['py-functions', 'py-lists-dicts'] },
];
