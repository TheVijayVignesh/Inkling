// Stage 1 chapters (M10) and the concept order. Existing concepts keep their fields unless overridden here;
// `new: true` concepts are created (their lesson text comes from the stage1 source entry). Chapter 0 is suggested,
// not required: later chapters link to it with `buildsOn` (never locks), not `prerequisites`.
export const chapters = [
  { n: 0, title: 'First steps', blurb: 'For someone who has never written JavaScript: run code and watch what it does.' },
  { n: 1, title: 'Values and types', blurb: 'What a value is, and how JavaScript compares and converts values.' },
  { n: 2, title: 'Functions and scope', blurb: 'Where names live, and what a function keeps hold of.' },
  { n: 3, title: 'Objects and collections', blurb: 'Shaping data, and the built-in containers.' },
  { n: 4, title: 'Errors and async', blurb: 'When things fail, and code that finishes later.' },
  { n: 5, title: 'Real-world JavaScript', blurb: 'What you meet in real repos, before Stage 2.' },
];

export const concepts = [
  { id: 'js-run', chapter: 0, new: true, title: 'Running code and console.log', prerequisites: [] },
  { id: 'js-variables', chapter: 0, new: true, title: 'Variables with let and const', prerequisites: ['js-run'] },
  { id: 'js-operators', chapter: 0, new: true, title: 'Operators and expressions', prerequisites: ['js-variables'] },
  { id: 'js-booleans', chapter: 0, new: true, title: 'Comparisons, booleans, and truthiness', prerequisites: ['js-operators'] },
  { id: 'js-conditionals', chapter: 0, new: true, title: 'if, else, and switch', prerequisites: ['js-booleans'] },
  { id: 'js-loops', chapter: 0, new: true, title: 'Loops: for, while, and for…of', prerequisites: ['js-conditionals'] },
  { id: 'js-function-basics', chapter: 0, new: true, title: 'Functions: define, call, return', prerequisites: ['js-variables'] },
  { id: 'js-collection-basics', chapter: 0, new: true, title: 'Arrays and objects: the basics', prerequisites: ['js-loops'] },

  { id: 'js-types', chapter: 1, prerequisites: [], buildsOn: ['js-operators', 'js-booleans'] },
  { id: 'js-equality', chapter: 1 },
  { id: 'js-numbers', chapter: 1 },
  { id: 'js-strings', chapter: 1 },
  { id: 'js-values-copy', chapter: 1, prerequisites: ['js-types'], buildsOn: ['js-collection-basics'] },

  { id: 'js-scope', chapter: 2, buildsOn: ['js-function-basics'] },
  { id: 'js-functions', chapter: 2, buildsOn: ['js-function-basics'] },
  { id: 'js-arrows', chapter: 2 },
  { id: 'js-closures', chapter: 2 },
  { id: 'js-this', chapter: 2 },
  { id: 'js-higher-order', chapter: 2 },

  { id: 'js-objects', chapter: 3 },
  { id: 'js-prototypes', chapter: 3 },
  { id: 'js-destructuring', chapter: 3, prerequisites: ['js-objects'] },
  { id: 'js-arrays', chapter: 3, buildsOn: ['js-collection-basics', 'js-loops'] },
  { id: 'js-collections', chapter: 3 },
  { id: 'js-immutability', chapter: 3 },
  { id: 'js-iterators', chapter: 3 },
  { id: 'js-memory-and-shapes', chapter: 3, new: true, title: 'Going deeper: memory, shapes and proxies', prerequisites: ['js-prototypes'], buildsOn: ['js-collections', 'js-arrays'] },

  { id: 'js-errors', chapter: 4 },
  { id: 'js-promises', chapter: 4 },
  { id: 'js-event-loop', chapter: 4 },
  { id: 'js-async', chapter: 4 },
  { id: 'js-loop-internals', chapter: 4, new: true, title: 'Going deeper: ticks, races and Node\'s loop', prerequisites: ['js-async'], buildsOn: ['js-event-loop'] },

  { id: 'js-modules', chapter: 5 },
  { id: 'js-json', chapter: 5 },
  { id: 'js-regex', chapter: 5 },
  { id: 'js-dates', chapter: 5 },
  { id: 'js-bug-patterns', chapter: 5 },
  { id: 'js-node-io', chapter: 5, new: true, title: 'Node I/O: events, streams, and bytes', prerequisites: ['js-event-loop'], buildsOn: ['js-modules'] },
  { id: 'js-packages-and-edges', chapter: 5, new: true, title: 'Going deeper: modules, patterns and time', prerequisites: ['js-modules'], buildsOn: ['js-regex', 'js-dates', 'js-node-io'] },
  { id: 'js-node-deeper', chapter: 5, new: true, title: 'Going deeper: Node streams, workers and async iteration', prerequisites: ['js-node-io'], buildsOn: ['js-iterators', 'js-async', 'js-packages-and-edges'] },
];
