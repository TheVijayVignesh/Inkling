// Chapters and the Stage 1 concept order of the C track (see content/js/src/chapters.mjs for the shape).
// WP-C-01 wrote Chapters 0 and 1; later writers append chapters and concepts serially.
export const chapters = [
  { n: 0, title: 'First steps', blurb: 'For someone who has never programmed: compile, run, read the output, and write small programs.' },
  { n: 1, title: 'Memory and pointers', blurb: 'Values are bytes at addresses: pointers, arrays, strings, structs and enums.' },
  { n: 2, title: 'Heap and ownership', blurb: 'Memory you manage yourself: malloc and free, who owns what, growable arrays, lists, hash tables, memory bugs and error handling.' },
  { n: 3, title: 'Numbers, UB, storage', blurb: 'Where C silently changes your numbers, what undefined behaviour licenses the compiler to do, and how storage, linkage and layout work.' },
];

export const concepts = [
  { id: 'c-run', chapter: 0, new: true, title: 'Compiling and running C', prerequisites: [] },
  { id: 'c-variables', chapter: 0, new: true, title: 'Variables, types and sizeof', prerequisites: ['c-run'] },
  { id: 'c-operators', chapter: 0, new: true, title: 'Operators and expressions', prerequisites: ['c-variables'] },
  { id: 'c-io-basics', chapter: 0, new: true, title: 'printf, getchar and fgets', prerequisites: ['c-variables'] },
  { id: 'c-control', chapter: 0, new: true, title: 'if, switch and loops', prerequisites: ['c-operators'] },
  { id: 'c-functions', chapter: 0, new: true, title: 'Functions and recursion', prerequisites: ['c-control'] },
  { id: 'c-arrays', chapter: 0, new: true, title: 'Arrays', prerequisites: ['c-control'] },
  { id: 'c-memory-model', chapter: 1, new: true, title: 'Bytes, addresses and lifetimes', prerequisites: [], buildsOn: ['c-functions', 'c-arrays'] },
  { id: 'c-pointers', chapter: 1, new: true, title: 'Pointers', prerequisites: ['c-memory-model'] },
  { id: 'c-pointer-arith', chapter: 1, new: true, title: 'Arrays, decay and pointer arithmetic', prerequisites: ['c-pointers'] },
  { id: 'c-pointer-decls', chapter: 1, new: true, title: 'Reading declarations and const', prerequisites: ['c-pointer-arith'] },
  { id: 'c-strings', chapter: 1, new: true, title: 'Strings and the string library', prerequisites: ['c-pointer-arith'] },
  { id: 'c-structs', chapter: 1, new: true, title: 'Structs and typedef', prerequisites: ['c-pointers'] },
  { id: 'c-enums-unions', chapter: 1, new: true, title: 'Enums, unions and tagged unions', prerequisites: ['c-structs'] },
  { id: 'c-malloc', chapter: 2, new: true, title: 'malloc, calloc, realloc, free', prerequisites: [], buildsOn: ['c-pointer-arith', 'c-strings'] },
  { id: 'c-ownership', chapter: 2, new: true, title: 'Ownership and API contracts', prerequisites: ['c-malloc'], buildsOn: ['c-structs'] },
  { id: 'c-dynamic-array', chapter: 2, new: true, title: 'Growable arrays', prerequisites: ['c-ownership'] },
  { id: 'c-linked-structures', chapter: 2, new: true, title: 'Linked lists and trees', prerequisites: ['c-ownership'] },
  { id: 'c-hash-tables', chapter: 2, new: true, title: 'Hash tables', prerequisites: ['c-linked-structures', 'c-dynamic-array'] },
  { id: 'c-memory-bugs', chapter: 2, new: true, title: 'Memory bugs and how to read them', prerequisites: ['c-ownership'] },
  { id: 'c-errors', chapter: 2, new: true, title: 'Error handling and cleanup', prerequisites: ['c-ownership'], buildsOn: ['c-io-basics'] },
  { id: 'c-integers', chapter: 3, new: true, title: 'Integer types, promotion and conversion', prerequisites: [], buildsOn: ['c-variables', 'c-operators'] },
  { id: 'c-floats', chapter: 3, new: true, title: 'Floating point', prerequisites: ['c-integers'] },
  { id: 'c-ub', chapter: 3, new: true, title: 'Undefined, unspecified and implementation-defined', prerequisites: ['c-integers'] },
  { id: 'c-bits', chapter: 3, new: true, title: 'Bit operations and flags', prerequisites: ['c-integers'], buildsOn: ['c-enums-unions'] },
  { id: 'c-storage', chapter: 3, new: true, title: 'const, volatile, restrict, storage and layout', prerequisites: ['c-ub'], buildsOn: ['c-structs', 'c-memory-model'] },
];
