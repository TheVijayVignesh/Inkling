// Chapters and the Stage 1 concept order of the cpp track (shape: content/js/src/chapters.mjs).
// WP-CPP-01 wrote chapters 0 and 1; later writers append their chapters and concepts here, in order.
export const chapters = [
  {
    n: 0,
    title: "A C programmer's first C++",
    blurb: 'Your C compiles; now write it the C++ way: streams, std::string, vector, references, and what the compiler does with your files. New to programming? Start with the C track.',
    needs: { language: 'c', upTo: 2 },
  },
  {
    n: 1,
    title: 'Classes and resources',
    blurb: 'Types that manage themselves: constructors, const, destructors that release, operators that read naturally.',
  },
  {
    n: 2,
    title: 'Value semantics and ownership',
    blurb: 'Copy, move, own and borrow: the part of C++ that has no equivalent elsewhere.',
  },
  {
    n: 3,
    title: 'Polymorphism and errors',
    blurb: 'Interfaces with virtual, and failure without exceptions: error codes, optional and expected, plus what exceptions are and why many codebases ban them.',
  },
  {
    n: 4,
    title: 'The standard library',
    blurb: 'Containers, iterators, algorithms, lambdas, optional and variant, and ranges: what real C++ is written in.',
  },
  {
    n: 5,
    title: 'Templates and compile-time',
    blurb: 'Generic code the compiler checks and writes for you: templates, deduction, concepts and constexpr.',
  },
  {
    n: 6,
    title: 'Building, tooling and the deep end',
    blurb: 'Multi-file projects, build systems and diagnostics, then the object model, memory and the modern features.',
  },
];

export const concepts = [
  { id: 'cpp-from-java-python', chapter: 0, new: true, title: 'C essentials for Java and Python programmers (skippable)', prerequisites: [] },
  { id: 'cpp-compile-model', chapter: 0, new: true, title: 'Compiling C++: namespaces, headers and what is not C', prerequisites: [], buildsOn: ['cpp-from-java-python'] },
  { id: 'cpp-streams', chapter: 0, new: true, title: 'Streams: cout, cin and string streams', prerequisites: ['cpp-compile-model'] },
  { id: 'cpp-string', chapter: 0, new: true, title: 'std::string and string_view', prerequisites: ['cpp-streams'] },
  { id: 'cpp-vector', chapter: 0, new: true, title: 'vector, array and span', prerequisites: ['cpp-string'] },
  { id: 'cpp-references', chapter: 0, new: true, title: 'References', prerequisites: ['cpp-vector'] },
  { id: 'cpp-auto-init', chapter: 0, new: true, title: 'auto, initialisation and structured bindings', prerequisites: ['cpp-references'] },

  { id: 'cpp-classes', chapter: 1, new: true, title: 'Classes and constructors', prerequisites: ['cpp-auto-init'] },
  { id: 'cpp-const', chapter: 1, new: true, title: 'const correctness', prerequisites: ['cpp-classes'] },
  { id: 'cpp-raii', chapter: 1, new: true, title: 'Destructors and RAII', prerequisites: ['cpp-const'] },
  { id: 'cpp-overloading', chapter: 1, new: true, title: 'Overloading functions and operators', prerequisites: ['cpp-raii'] },
  { id: 'cpp-conversions', chapter: 1, new: true, title: 'Conversions, casts and enum class', prerequisites: ['cpp-overloading'] },

  { id: 'cpp-copy', chapter: 2, new: true, title: 'Copying: copy constructor, assignment and the rule of three', prerequisites: ['cpp-conversions'], buildsOn: ['cpp-raii'] },
  { id: 'cpp-move', chapter: 2, new: true, title: 'Moving: std::move, noexcept and the rule of five', prerequisites: ['cpp-copy'] },
  { id: 'cpp-smart-pointers', chapter: 2, new: true, title: 'Smart pointers: unique_ptr, shared_ptr and weak_ptr', prerequisites: ['cpp-move'] },
  { id: 'cpp-lifetime', chapter: 2, new: true, title: 'Lifetime: dangling, temporaries and invalidation', prerequisites: ['cpp-smart-pointers'] },

  { id: 'cpp-inheritance', chapter: 3, new: true, title: 'Inheritance and composition', prerequisites: ['cpp-lifetime'] },
  { id: 'cpp-virtual', chapter: 3, new: true, title: 'virtual functions and the object model', prerequisites: ['cpp-inheritance'] },
  { id: 'cpp-exceptions', chapter: 3, new: true, title: 'Errors: exceptions (read) and error codes, optional, expected', prerequisites: ['cpp-virtual'], buildsOn: ['cpp-raii'] },
  { id: 'cpp-exception-safety', chapter: 3, new: true, title: 'Exception safety, noexcept and rollback', prerequisites: ['cpp-exceptions'], buildsOn: ['cpp-move'] },

  { id: 'cpp-containers', chapter: 4, new: true, title: 'Containers: map, set and unordered_*', prerequisites: ['cpp-exception-safety'], buildsOn: ['cpp-vector'] },
  { id: 'cpp-iterators', chapter: 4, new: true, title: 'Iterators and range-for', prerequisites: ['cpp-containers'] },
  { id: 'cpp-callables', chapter: 4, new: true, title: 'Lambdas, std::function and callables', prerequisites: ['cpp-iterators'], buildsOn: ['cpp-lifetime'] },
  { id: 'cpp-algorithms', chapter: 4, new: true, title: 'Standard algorithms', prerequisites: ['cpp-callables'] },
  { id: 'cpp-vocab-types', chapter: 4, new: true, title: 'optional, variant, tuple and friends', prerequisites: ['cpp-algorithms'], buildsOn: ['cpp-exceptions'] },
  { id: 'cpp-ranges', chapter: 4, new: true, title: 'Ranges and views', prerequisites: ['cpp-vocab-types'], buildsOn: ['cpp-iterators', 'cpp-callables'] },

  { id: 'cpp-fn-templates', chapter: 5, new: true, title: 'Function templates and deduction', prerequisites: ['cpp-ranges'], buildsOn: ['cpp-callables'] },
  { id: 'cpp-class-templates', chapter: 5, new: true, title: 'Class templates, specialisation and CRTP', prerequisites: ['cpp-fn-templates'], buildsOn: ['cpp-iterators'] },
  { id: 'cpp-deduction', chapter: 5, new: true, title: 'auto, decltype and return type deduction', prerequisites: ['cpp-class-templates'] },
  { id: 'cpp-meta', chapter: 5, new: true, title: 'Variadic templates, traits and SFINAE (reading)', prerequisites: ['cpp-deduction'] },
  { id: 'cpp-concepts', chapter: 5, new: true, title: 'Concepts and constraints', prerequisites: ['cpp-meta'], buildsOn: ['cpp-fn-templates'] },
  { id: 'cpp-constexpr', chapter: 5, new: true, title: 'constexpr, consteval and compile-time evaluation', prerequisites: ['cpp-concepts'] },

  { id: 'cpp-headers-odr', chapter: 6, new: true, title: 'Headers, translation units and the one-definition rule', prerequisites: ['cpp-constexpr'], buildsOn: ['cpp-compile-model'] },
  { id: 'cpp-cmake', chapter: 6, new: true, title: 'CMake at reading level', prerequisites: ['cpp-headers-odr'] },
  { id: 'cpp-tooling', chapter: 6, new: true, title: 'Warnings, errors, sanitizers and tests', prerequisites: ['cpp-cmake'] },
  { id: 'cpp-object-model', chapter: 6, new: true, title: 'Value categories, elision and object lifetime', prerequisites: ['cpp-tooling'], buildsOn: ['cpp-move', 'cpp-deduction'] },
  { id: 'cpp-memory-optimizer', chapter: 6, new: true, title: 'Layout, aliasing, allocators and the optimiser', prerequisites: ['cpp-object-model'] },
  { id: 'cpp-concurrency', chapter: 6, new: true, title: 'Threads, mutexes and atomics (reading)', prerequisites: ['cpp-memory-optimizer'], buildsOn: ['cpp-raii'] },
  { id: 'cpp-modern', chapter: 6, new: true, title: 'Coroutines, modules and C++23 in one tour', prerequisites: ['cpp-concurrency'], buildsOn: ['cpp-concepts', 'cpp-vocab-types'] },
];
