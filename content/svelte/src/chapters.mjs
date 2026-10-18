// Stage 1 chapters (M10) and the concept order; see content/js/src/chapters.mjs for the format.
export const chapters = [
  { n: 0, title: 'Your first component', blurb: 'Assumes JavaScript Chapter 0 and nothing more. Every lesson renders live.', needs: { language: 'js', upTo: 0 } },
  { n: 1, title: 'Components and state', blurb: 'Splitting a page into parts, and giving them state and events.', needs: { language: 'js', upTo: 3 } },
  { n: 2, title: 'Reactivity', blurb: 'What updates, when, and why.', needs: { language: 'js', upTo: 3 } },
  { n: 3, title: 'Template logic', blurb: 'Branches, lists, forms and reusable markup.', needs: { language: 'js', upTo: 4 } },
  { n: 4, title: 'Sharing and lifecycle', blurb: 'State across components, and across time.', needs: { language: 'js', upTo: 5 } },
  { n: 5, title: 'SvelteKit', blurb: 'From component to app.', needs: { language: 'js', upTo: 5 } },
];

export const concepts = [
  { id: 'svelte-file', chapter: 0, new: true, title: 'What a .svelte file is', prerequisites: [] },
  { id: 'svelte-expressions', chapter: 0, new: true, title: 'Expressions in markup', prerequisites: ['svelte-file'] },
  { id: 'svelte-styles', chapter: 0, new: true, title: 'Scoped styles', prerequisites: ['svelte-file'] },
  { id: 'svelte-onclick', chapter: 0, new: true, title: 'Handling a click', prerequisites: ['svelte-expressions'] },
  { id: 'svelte-counter', chapter: 0, new: true, title: 'A counter with $state', prerequisites: ['svelte-onclick'] },

  { id: 'svelte-components', chapter: 1, buildsOn: ['svelte-file', 'svelte-expressions'] },
  { id: 'svelte-props', chapter: 1 },
  { id: 'svelte-bindable', chapter: 1 },
  { id: 'svelte-state', chapter: 1, buildsOn: ['svelte-counter'] },
  { id: 'svelte-events', chapter: 1, buildsOn: ['svelte-onclick'] },

  { id: 'svelte-state-proxies', chapter: 2 },
  { id: 'svelte-derived', chapter: 2 },
  { id: 'svelte-derived-by', chapter: 2 },
  { id: 'svelte-effects', chapter: 2 },
  { id: 'svelte-effect-phases', chapter: 2 },
  { id: 'svelte-pitfalls', chapter: 2 },

  { id: 'svelte-control', chapter: 3 },
  { id: 'svelte-await', chapter: 3 },
  { id: 'svelte-bindings', chapter: 3 },
  { id: 'svelte-attributes', chapter: 3, buildsOn: ['svelte-styles'] },
  { id: 'svelte-snippets', chapter: 3 },
  { id: 'svelte-composition', chapter: 3 },

  { id: 'svelte-context', chapter: 4 },
  { id: 'svelte-lifecycle', chapter: 4 },
  { id: 'svelte-stores', chapter: 4 },
  { id: 'svelte-transitions', chapter: 4 },

  { id: 'svelte-routing', chapter: 5 },
  { id: 'svelte-load', chapter: 5 },
  { id: 'svelte-server', chapter: 5 },
  { id: 'svelte-actions', chapter: 5 },
  { id: 'svelte-errors', chapter: 5 },
  { id: 'svelte-invalidation', chapter: 5 },
  { id: 'svelte-project', chapter: 5, new: true, title: 'A SvelteKit project', prerequisites: ['svelte-invalidation'] },
  { id: 'svelte-frontier', chapter: 5, new: true, title: 'Svelte at the edges: async, custom elements, security, migration', prerequisites: ['svelte-project'] },
];
