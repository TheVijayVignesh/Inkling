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
  // Chapter 1 · The rendering model
  { id: 'react-render-commit', chapter: 1, new: true, title: 'Trigger, render, commit', prerequisites: ['react-state-intro'] },
  { id: 'react-state-snapshot', chapter: 1, new: true, title: 'State as a snapshot', prerequisites: ['react-render-commit'] },
  { id: 'react-state-objects', chapter: 1, new: true, title: 'Updating objects and arrays in state', prerequisites: ['react-state-snapshot'] },
  { id: 'react-state-structure', chapter: 1, new: true, title: 'Choosing the state structure', prerequisites: ['react-state-objects'] },
  { id: 'react-reconciliation', chapter: 1, new: true, title: 'Identity and reconciliation', prerequisites: ['react-state-structure'] },
  { id: 'react-keys-deep', chapter: 1, new: true, title: 'Keys in depth', prerequisites: ['react-reconciliation'] },
  { id: 'react-purity-strict', chapter: 1, new: true, title: 'Purity and Strict Mode', prerequisites: ['react-keys-deep'] },
  // Chapter 2 · Effects and refs
  { id: 'react-effects', chapter: 2, new: true, title: 'Effects and when they run', prerequisites: ['react-purity-strict'], buildsOn: ['react-state-intro'] },
  { id: 'react-effect-cleanup', chapter: 2, new: true, title: 'Cleanup', prerequisites: ['react-effects'] },
  { id: 'react-effect-deps', chapter: 2, new: true, title: 'Dependencies', prerequisites: ['react-effect-cleanup'] },
  { id: 'react-stale-closures', chapter: 2, new: true, title: 'Stale closures', prerequisites: ['react-effect-deps'] },
  { id: 'react-no-effect', chapter: 2, new: true, title: 'You might not need an effect', prerequisites: ['react-stale-closures'] },
  { id: 'react-fetching', chapter: 2, new: true, title: 'Fetching data and races', prerequisites: ['react-no-effect'] },
  { id: 'react-refs', chapter: 2, new: true, title: 'Refs and the DOM', prerequisites: ['react-fetching'] },
  { id: 'react-layout-effects', chapter: 2, new: true, title: 'Layout effects', prerequisites: ['react-refs'] },
  // Chapter 3 · Sharing state and composition
  { id: 'react-lifting-state', chapter: 3, new: true, title: 'Lifting state up', prerequisites: ['react-layout-effects'], buildsOn: ['react-state-structure'] },
  { id: 'react-context', chapter: 3, new: true, title: 'Context', prerequisites: ['react-lifting-state'] },
  { id: 'react-context-performance', chapter: 3, new: true, title: 'Context and re-renders', prerequisites: ['react-context'] },
  { id: 'react-reducers', chapter: 3, new: true, title: 'Reducers', prerequisites: ['react-context-performance'] },
  { id: 'react-custom-hooks', chapter: 3, new: true, title: 'Custom hooks and the Rules of Hooks', prerequisites: ['react-reducers'] },
  { id: 'react-composition', chapter: 3, new: true, title: 'Composition and portals', prerequisites: ['react-custom-hooks'] },
  // Chapter 4 · Forms and accessibility
  { id: 'react-controlled-inputs', chapter: 4, new: true, title: 'Controlled and uncontrolled inputs', prerequisites: ['react-composition'] },
  { id: 'react-form-actions', chapter: 4, new: true, title: 'Form actions', prerequisites: ['react-controlled-inputs'] },
  { id: 'react-accessibility', chapter: 4, new: true, title: 'Accessibility', prerequisites: ['react-form-actions'] },
  { id: 'react-form-validation', chapter: 4, new: true, title: 'Form validation and error display', prerequisites: ['react-accessibility'] },
  // Chapter 5 · Performance and concurrency
  { id: 'react-memo', chapter: 5, new: true, title: 'memo, useMemo and useCallback', prerequisites: ['react-form-validation'], buildsOn: ['react-context-performance'] },
  { id: 'react-profiling', chapter: 5, new: true, title: 'Measuring and fixing renders', prerequisites: ['react-memo'] },
  { id: 'react-suspense', chapter: 5, new: true, title: 'Suspense and lazy loading', prerequisites: ['react-profiling'] },
  { id: 'react-transitions', chapter: 5, new: true, title: 'Transitions and deferred values', prerequisites: ['react-suspense'] },
  { id: 'react-error-boundaries', chapter: 5, new: true, title: 'Error boundaries', prerequisites: ['react-transitions'] },
  { id: 'react-concurrent-internals', chapter: 5, new: true, title: 'How concurrent rendering works', prerequisites: ['react-error-boundaries'] },
  // Chapter 6 · React in real codebases
  { id: 'react-typescript', chapter: 6, new: true, title: 'TypeScript with React', prerequisites: ['react-concurrent-internals'] },
  { id: 'react-testing', chapter: 6, new: true, title: 'Testing components', prerequisites: ['react-typescript'] },
  { id: 'react-ssr-hydration', chapter: 6, new: true, title: 'Server rendering and hydration', prerequisites: ['react-testing'] },
  { id: 'react-project-structure', chapter: 6, new: true, title: 'Reading a real React project', prerequisites: ['react-ssr-hydration'] },
  { id: 'react-bug-patterns', chapter: 6, new: true, title: 'The catalogue of React bugs', prerequisites: ['react-project-structure'] },
  { id: 'react-frontier', chapter: 6, new: true, title: 'Frontier: servers, the compiler and new APIs (optional)', prerequisites: ['react-bug-patterns'] },
];
