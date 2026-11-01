// Chapters and the Stage 1 concept order of the react track (see content/js/src/chapters.mjs for the shape).
// A new concept: { id: 'react-name', chapter: 0, title: 'Title', new: true, lesson: { mentalModel, snippet, gotcha } }.
// React: examples render on React's development build (jsdom in the build, the sandbox frame in the app); fence ```jsx (```tsx for
// TypeScript); code <= 16 lines per part. A chapter suggests the JS track first: needs: { language: 'js', upTo: 3 }.
// The full plan (43 concepts, prerequisites, what each must teach) is docs/audit/react/BRIEF_REACT_COMMON.md. Writers add their
// concept rows here IN THE PLAN'S ORDER; until then only the worked example (react-effects) exists, with no prerequisites.
export const chapters = [
  { n: 0, title: 'Your first components', blurb: 'JSX, components, props, lists, events and a first piece of state. Assumes JavaScript up to objects and arrays.', needs: { language: 'js', upTo: 3 } },
  { n: 1, title: 'The rendering model', blurb: 'What a render is, state as a snapshot, immutable updates, and how React decides what to keep.', needs: { language: 'js', upTo: 3 } },
  { n: 2, title: 'Effects and refs', blurb: 'Reaching outside React: effects, cleanup, dependencies, stale closures, data fetching and refs.', needs: { language: 'js', upTo: 4 } },
  { n: 3, title: 'Sharing state and composition', blurb: 'Lifting state, context, reducers, custom hooks and composition patterns.', needs: { language: 'js', upTo: 3 } },
  { n: 4, title: 'Forms and accessibility', blurb: 'Controlled inputs, form actions and building for every user.', needs: { language: 'js', upTo: 4 } },
  { n: 5, title: 'Performance and concurrency', blurb: 'Memoisation, measuring renders, Suspense, transitions, error boundaries and the concurrent renderer.', needs: { language: 'js', upTo: 4 } },
  { n: 6, title: 'React in real codebases', blurb: 'TypeScript, testing, server rendering, project structure and the bugs you will meet. The last lesson is optional reading.', needs: { language: 'js', upTo: 5 } },
];
export const concepts = [
  // Chapter 0 · Your first components
  { id: 'react-jsx', chapter: 0, new: true, title: 'JSX', prerequisites: [] },
  { id: 'react-components', chapter: 0, new: true, title: 'Components', prerequisites: ['react-jsx'] },
  { id: 'react-props', chapter: 0, new: true, title: 'Props', prerequisites: ['react-components'] },
  { id: 'react-conditional', chapter: 0, new: true, title: 'Conditional rendering', prerequisites: ['react-props'] },
  { id: 'react-lists', chapter: 0, new: true, title: 'Rendering lists and keys', prerequisites: ['react-conditional'] },
  { id: 'react-events', chapter: 0, new: true, title: 'Handling events', prerequisites: ['react-props'] },
  { id: 'react-state-intro', chapter: 0, new: true, title: 'State: a component\'s memory', prerequisites: ['react-events'] },
  // WORKED EXAMPLE (overnight engine worker, 2026-11-10). Chapter 2.
  { id: 'react-effects', chapter: 2, new: true, title: 'Effects and when they run', prerequisites: [] },
];
