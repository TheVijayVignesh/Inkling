// Chapters and the Stage 1 concept order of the rust track (see content/js/src/chapters.mjs for the shape).
// A new concept: { id: 'rust-name', chapter: 0, title: 'Title', new: true, lesson: { mentalModel, snippet, gotcha } }.
// Rust: examples are compiled and run at build time with the pinned rustc (edition 2024); fence ```rust; code <= 18 lines per part.
// The full plan (chapters 0-8, 44 concepts, prerequisites) is docs/audit/rust/BRIEF_RUST_COMMON.md. Writers append their chapter
// rows and concept rows IN THE BRIEF'S ORDER; a row's prerequisites must already be in this list (the build checks it).
// rust-ownership (the worked example, written with the engine) has no prerequisites yet because Chapter 0 does not exist yet: the
// Chapter 0 writer sets it to the brief's prerequisites (['rust-functions']) and inserts Chapter 0 rows BEFORE it.
export const chapters = [
  { n: 0, title: 'First steps', blurb: 'For someone who has never programmed: what a program and a compiler are, printing, values and types, deciding, repeating, functions, lists and reading input.' },
  { n: 1, title: 'Ownership and borrowing', blurb: 'The idea Rust is built on: who owns a value, when it is freed, and how to lend it out safely. Learn to read the borrow checker.' },
  { n: 2, title: 'Types, data and errors', blurb: 'Structs and enums, pattern matching, Option and Result, error design, collections and text.' },
  { n: 3, title: 'Traits and generics', blurb: 'Shared behaviour: traits, generics and bounds, the standard traits, trait objects and dynamic dispatch, associated types.' },
  { n: 4, title: 'Closures and iterators', blurb: 'Functions as values: closures and their capture, the Iterator trait, adapters, and idiomatic pipelines.' },
  { n: 5, title: 'Memory and smart pointers', blurb: 'Box, Rc and Weak, interior mutability (Cell, RefCell, OnceCell), Drop and RAII.' },
  { n: 6, title: 'Real programs', blurb: 'Modules, crates and Cargo; testing; and reading compiler errors and Clippy as a skill.' },
];
export const concepts = [
  { id: 'rust-hello', chapter: 0, new: true, title: 'Programs, compiling and println!', prerequisites: [] },
  { id: 'rust-variables', chapter: 0, new: true, title: 'Variables, mutability and shadowing', prerequisites: ['rust-hello'] },
  { id: 'rust-numbers', chapter: 0, new: true, title: 'Numbers and arithmetic', prerequisites: ['rust-variables'] },
  { id: 'rust-text-intro', chapter: 0, new: true, title: 'Text, formatting and chars', prerequisites: ['rust-variables'] },
  { id: 'rust-conditionals', chapter: 0, new: true, title: 'Booleans and if', prerequisites: ['rust-numbers'] },
  { id: 'rust-loops', chapter: 0, new: true, title: 'Loops', prerequisites: ['rust-conditionals'] },
  { id: 'rust-functions', chapter: 0, new: true, title: 'Functions', prerequisites: ['rust-loops'] },
  { id: 'rust-collections-intro', chapter: 0, new: true, title: 'Arrays, vectors and tuples', prerequisites: ['rust-functions'] },
  { id: 'rust-input', chapter: 0, new: true, title: 'Reading input and parsing', prerequisites: ['rust-collections-intro', 'rust-text-intro'] },
  { id: 'rust-ownership', chapter: 1, new: true, title: 'Ownership and moves', prerequisites: ['rust-functions'], buildsOn: ['rust-collections-intro'] },
  { id: 'rust-clone-copy', chapter: 1, new: true, title: 'Copy, Clone and the cost of copies', prerequisites: ['rust-ownership'] },
  { id: 'rust-borrowing', chapter: 1, new: true, title: 'References and the borrowing rules', prerequisites: ['rust-clone-copy'] },
  { id: 'rust-slices', chapter: 1, new: true, title: 'Slices: &str and &[T]', prerequisites: ['rust-borrowing'], buildsOn: ['rust-text-intro'] },
  { id: 'rust-lifetimes', chapter: 1, new: true, title: 'Lifetimes: why references can\'t dangle', prerequisites: ['rust-slices'] },
  { id: 'rust-lifetimes-deep', chapter: 1, new: true, title: 'Lifetimes in structs, \'static and reborrowing', prerequisites: ['rust-lifetimes'] },
  { id: 'rust-structs', chapter: 2, new: true, title: 'Structs and methods', prerequisites: ['rust-ownership'], buildsOn: ['rust-borrowing'] },
  { id: 'rust-enums-match', chapter: 2, new: true, title: 'Enums and match', prerequisites: ['rust-structs'] },
  { id: 'rust-option', chapter: 2, new: true, title: 'Option: no null', prerequisites: ['rust-enums-match'] },
  { id: 'rust-result', chapter: 2, new: true, title: 'Result and the ? operator', prerequisites: ['rust-option'] },
  { id: 'rust-error-design', chapter: 2, new: true, title: 'Designing errors', prerequisites: ['rust-result'], buildsOn: ['rust-enums-match'] },
  { id: 'rust-patterns', chapter: 2, new: true, title: 'Patterns in depth', prerequisites: ['rust-enums-match'] },
  { id: 'rust-collections', chapter: 2, new: true, title: 'Collections: Vec, HashMap, BTreeMap, sets', prerequisites: ['rust-option'], buildsOn: ['rust-borrowing'] },
  { id: 'rust-strings', chapter: 2, new: true, title: 'Working with strings', prerequisites: ['rust-slices', 'rust-collections'] },
  { id: 'rust-traits', chapter: 3, new: true, title: 'Traits', prerequisites: ['rust-structs'] },
  { id: 'rust-generics', chapter: 3, new: true, title: 'Generics and trait bounds', prerequisites: ['rust-traits'] },
  { id: 'rust-std-traits', chapter: 3, new: true, title: 'The standard traits', prerequisites: ['rust-generics'] },
  { id: 'rust-trait-objects', chapter: 3, new: true, title: 'Trait objects and dynamic dispatch', prerequisites: ['rust-std-traits'] },
  { id: 'rust-assoc-types', chapter: 3, new: true, title: 'Associated types, impl Trait and blanket impls', prerequisites: ['rust-trait-objects'] },
  { id: 'rust-closures', chapter: 4, new: true, title: 'Closures', prerequisites: ['rust-generics', 'rust-borrowing'] },
  { id: 'rust-iterators', chapter: 4, new: true, title: 'The Iterator trait', prerequisites: ['rust-closures', 'rust-assoc-types'] },
  { id: 'rust-iterator-patterns', chapter: 4, new: true, title: 'Iterator pipelines', prerequisites: ['rust-iterators'] },
  { id: 'rust-box-rc', chapter: 5, new: true, title: 'Box, Rc and Weak', prerequisites: ['rust-trait-objects'], buildsOn: ['rust-ownership'] },
  { id: 'rust-interior-mutability', chapter: 5, new: true, title: 'Interior mutability', prerequisites: ['rust-box-rc'] },
  { id: 'rust-drop-raii', chapter: 5, new: true, title: 'Drop and RAII', prerequisites: ['rust-interior-mutability'] },
  { id: 'rust-modules-cargo', chapter: 6, new: true, title: 'Modules, crates and Cargo', prerequisites: ['rust-traits'], buildsOn: ['rust-structs'] },
  { id: 'rust-testing', chapter: 6, new: true, title: 'Testing', prerequisites: ['rust-modules-cargo', 'rust-result'] },
  { id: 'rust-compiler-errors', chapter: 6, new: true, title: 'Reading compiler errors and Clippy', prerequisites: ['rust-testing'], buildsOn: ['rust-lifetimes', 'rust-traits'] },
];
