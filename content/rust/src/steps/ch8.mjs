// Rust Chapter 8 · Expert Rust: rust-unsafe-ub, rust-macros, rust-performance. Senior depth. Facts follow the Rust Book ch. 20.1 and 20.5, the Rustonomicon,
// the Reference (behavior considered undefined, macros by example), the edition guide (edition 2024), the std docs (mem::size_of, Cow, Vec) and the
// Clippy lint list. There is no Miri on the build machine: undefined behaviour is taught by reasoning and the docs (docs-verified, never by an output),
// plus programs rustc rejects (E0133) and sound alternatives that run. Proc macros are reading only (a proc-macro needs its own crate).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-unsafe-ub': [book('ch20-01-unsafe-rust.html', 'Unsafe Rust'), { title: 'The Rustonomicon', url: 'https://doc.rust-lang.org/nomicon/' }, reference('behavior-considered-undefined.html', 'Behavior considered undefined'), errorCode('E0133', 'unsafe operation outside an unsafe block')],
  'rust-macros': [book('ch20-05-macros.html', 'Macros'), reference('macros-by-example.html', 'Macros by example'), { title: 'The Little Book of Rust Macros', url: 'https://veykril.github.io/tlborm/' }],
  'rust-performance': [{ title: 'The Rust Performance Book', url: 'https://nnethercote.github.io/perf-book/' }, std('std/mem/fn.size_of.html', 'mem::size_of'), std('std/borrow/enum.Cow.html', 'Cow'), { title: 'Clippy lints: perf group', url: 'https://rust-lang.github.io/rust-clippy/master/index.html#?groups=perf' }],
};

// ---------------------------------------------------------------- rust-unsafe-ub
export const unsafeSnippet = L(
  'use std::slice;',
  '',
  'fn split_mut(v: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {',
  '    let len = v.len();',
  '    let p = v.as_mut_ptr();',
  '    assert!(mid <= len);',
  '    // SAFETY: the ranges are disjoint and inside `v`, which we hold exclusively.',
  '    unsafe { (slice::from_raw_parts_mut(p, mid), slice::from_raw_parts_mut(p.add(mid), len - mid)) }',
  '}',
  '',
  'fn main() {',
  '    let mut a = [1, 2, 3, 4];',
  '    let (l, r) = split_mut(&mut a, 1);',
  '    l[0] = 10;',
  '    r[0] = 20;',
  '    println!("{:?}", a);',
  '}',
);
const ubDeref = L('fn main() {', '    let x = 5;', '    let p = &x as *const i32;', '    println!("{}", *p);', '}');
const ubUnsafeFn = L('unsafe fn danger(n: i32) -> i32 { n + 1 }', '', 'fn main() {', '    let v = danger(1);', '    println!("{v}");', '}');
const ubStatic = L('static mut N: u32 = 0;', '', 'fn main() {', '    unsafe { N += 1; }', '    unsafe { println!("{}", N); }', '}');

// ---------------------------------------------------------------- rust-macros
export const macrosSnippet = L(
  'macro_rules! maxm {',
  '    ($x:expr) => ($x);',
  '    ($x:expr, $($rest:expr),+) => {{ let a = $x; let b = maxm!($($rest),+); if a > b { a } else { b } }};',
  '}',
  'macro_rules! make_struct {',
  '    ($name:ident { $($f:ident : $t:ty),* }) => {',
  '        struct $name { $($f: $t),* }',
  '    };',
  '}',
  'make_struct!(P { x: i32, y: i32 });',
  'fn main() {',
  '    let p = P { x: 1, y: 2 };',
  '    println!("{} {}", maxm!(3, 9, 4), p.x + p.y);',
  '}',
);
const mcNoRule = L('macro_rules! twice {', '    ($x:expr) => { $x * 2 };', '}', 'fn main() {', '    println!("{}", twice!(1, 2));', '}');
const mcOrder = L('fn main() {', '    hello!();', '}', 'macro_rules! hello {', '    () => { println!("hi") };', '}');

// ---------------------------------------------------------------- rust-performance
export const perfSnippet = L(
  'use std::borrow::Cow;',
  'use std::mem::size_of;',
  '',
  "fn clean(s: &str) -> Cow<'_, str> {",
  '    if s.contains(\' \') { Cow::Owned(s.replace(\' \', "_")) } else { Cow::Borrowed(s) }',
  '}',
  '',
  'fn main() {',
  '    let a = clean("plain");',
  '    let b = clean("two words");',
  '    println!("{} {} {}", matches!(a, Cow::Borrowed(_)), matches!(b, Cow::Owned(_)), b);',
  '    println!("{} {} {}", size_of::<u64>(), size_of::<Option<Box<i32>>>(), size_of::<Box<i32>>());',
  '    let mut v = Vec::with_capacity(100);',
  '    v.push(1);',
  '    println!("{} {}", v.len(), v.capacity() >= 100);',
  '}',
);
const pfVec = L('fn main() {', '    let v = vec![3, 1, 2];', '    let total: i32 = v.iter().sum();', '    println!("{total}");', '}');

export default {
  // ------------------------------------------------------------ rust-unsafe-ub
  'rust-unsafe-ub': [
    guess(
      'A guess first. A raw pointer to a perfectly good variable is dereferenced in safe code. What happens when this is built?',
      ubDeref,
      ['It shows 5', 'rustc rejects line 4: dereferencing a raw pointer needs unsafe (E0133)', 'It panics', 'It shows the address'],
      1,
      'Creating a raw pointer is safe, but reading through it is not: the compiler cannot check that the pointer is valid, aligned and still alive. So the dereference needs an `unsafe` block, and without one rustc says E0133, "dereference of raw pointer is unsafe and requires unsafe block".',
      undefined,
      { error: { code: 'E0133', line: 4 } },
    ),
    explain(
      'The five superpowers, and what unsafe does not do',
      '`unsafe` does not turn the checks off; it unlocks five extra operations that the compiler cannot verify: dereference a raw pointer, call an `unsafe fn`, access or modify a mutable `static`, implement an `unsafe trait` (such as Send), and read the fields of a union. The borrow checker still runs inside an unsafe block. An `unsafe fn` states a contract in its docs ("# Safety"); each use sits in an `unsafe { }` with a `// SAFETY:` comment saying why the contract holds.',
      L('fn main() {', '    let mut n = 10;', '    let p = &mut n as *mut i32;', '    // SAFETY: p points to the live local n, and n is not used while p is.', '    unsafe {', '        *p += 1;', '        println!("{}", *p);', '    }', '    println!("{n}");', '}'),
      '11\n11',
    ),
    explain(
      'Undefined behaviour: the contract the compiler relies on',
      'Undefined behaviour (UB) means the program has broken a rule the compiler assumed, so the compiler may do anything: crash, "work", or silently corrupt data, and a different compiler version or optimisation level may change which. The Reference lists it: two live `&mut` to one place (or `&mut` and `&`) aliasing; an invalid value (a bool that is not 0 or 1, a null reference, a char outside the Unicode range, uninitialised memory read as an integer); reading or writing out of bounds or after free; a data race; calling a function with the wrong ABI. Safe Rust cannot cause UB. Because there is no defined output, this course never shows the "result" of UB.',
    ),
    explain(
      'Wrapping unsafe in a safe abstraction',
      'The craft of unsafe Rust is a small `unsafe` core with a safe interface, whose checks make the contract hold for every possible caller. The standard library does this everywhere. Splitting one `&mut [T]` into two disjoint halves cannot be written in safe Rust (the borrow checker sees two `&mut` of the same slice), but it is sound: the halves do not overlap. `assert!` checks the one thing callers could get wrong. Miri, an interpreter that detects UB at run time, is how such code is tested in practice (reading: it is not available on this course\'s build machine).',
      unsafeSnippet,
      '[10, 20, 3, 4]',
    ),
    explainCE(
      'Edition 2024: static mut references are denied',
      'A `static mut` is global state that anyone can change, so every access is unsafe. In edition 2024, making a reference to one is an error by default (the lint `static_mut_refs`, "creating a shared reference to mutable static"), because the reference might alias a write. `println!("{}", N)` takes a reference. Copy the value out first (`let v = N;`), use `&raw const N`, or better: use an `AtomicU32`, or `Mutex` in a `static`, which need no unsafe at all. Edition 2024 also wants `unsafe extern "C" { }`, `#[unsafe(no_mangle)]`, and an `unsafe { }` block even inside an `unsafe fn` (lint `unsafe_op_in_unsafe_fn`, a warning).',
      ubStatic,
      { contains: 'mutable static', line: 5 },
    ),
    watch(
      'Follow the snippet. `split_mut` takes one exclusive borrow of the slice and returns two. It checks `mid <= len` (the one thing a caller could get wrong), then builds two slices from the raw pointer: the first starts at p and has `mid` items, the second starts at `p.add(mid)` and has the rest. They cannot overlap, so handing out both `&mut` is sound. main writes through each half: `l[0]` is item 0 of the array, and `r[0]` is item 1 (the second half starts at index 1), so the array becomes [10, 20, 3, 4].',
      '[10, 20, 3, 4]',
    ),
    gotcha(
      'An `unsafe fn` can be called only from an unsafe context. `danger` is declared unsafe because it has a contract the compiler cannot check, so calling it from safe code is E0133, "call to unsafe function `danger` is unsafe and requires unsafe block". Writing `unsafe { danger(1) }` silences the error and takes the responsibility: you have promised the contract holds.',
      ubUnsafeFn,
      undefined,
      { code: 'E0133', line: 4 },
    ),
    recap(
      'unsafe unlocks five operations (raw pointer dereference, unsafe fn call, mutable static, unsafe trait impl, union fields); it does not disable the borrow checker.',
      'UB breaks a rule the compiler relies on (aliasing &mut, invalid values, out-of-bounds, use-after-free, data races): the result is unpredictable, so it is never tested by its output.',
      'Keep unsafe small, put the checks in a safe function, and write a // SAFETY: comment at every use; Miri finds UB at run time.',
      'Edition 2024 denies references to a static mut, and wants unsafe extern and #[unsafe(no_mangle)].',
    ),
  ],

  // ------------------------------------------------------------ rust-macros
  'rust-macros': [
    guess(
      'A guess first. A macro with one rule is called with two arguments. What happens when this is built?',
      mcNoRule,
      ['It shows 2', 'It shows 4', 'rustc rejects it: no rule of the macro matches the arguments', 'It shows 1 2'],
      2,
      'A `macro_rules!` macro matches its input against its rules like a `match`. `($x:expr)` accepts exactly one expression; the second argument is a token the rule did not expect. Macro errors have no E-code: the message is "no rules expected `,`", with a note showing which rule was tried.',
      undefined,
      { error: { contains: 'no rules expected', line: 5 } },
    ),
    explain(
      'Matchers, fragments and repetition',
      'A `macro_rules!` macro is a list of rules, `(pattern) => { expansion }`. In the pattern, `$name:fragment` captures a piece of syntax of a kind: `expr` (an expression), `ident` (a name), `ty` (a type), `tt` (any one token tree) and others. `$( ... ),*` repeats a pattern separated by commas (`+` for at least one); the expansion repeats `$( ... )*` the same way. The macro runs at compile time and is replaced by the code it writes: it can create items (structs, functions), which a function cannot.',
      L('macro_rules! sum {', '    () => (0);', '    ($x:expr $(, $rest:expr)*) => ($x + sum!($($rest),*));', '}', 'macro_rules! make_fn {', '    ($name:ident, $val:expr) => { fn $name() -> i32 { $val } };', '}', 'make_fn!(seven, 3 + 4);', 'fn main() {', '    println!("{} {}", sum!(1, 2, 3), seven());', '}'),
      '6 7',
    ),
    explain(
      'Hygiene, recursion and exporting',
      'Macros are hygienic: a name the macro creates (`x` inside it) is invisible to the code around it, and the caller\'s `x` is invisible to the macro, so the two never clash. A macro can call itself, which is how repetition is often written, up to a recursion limit. `#[macro_export]` makes a macro available at the crate root for other crates. A macro must be defined above its first use in the file (or imported with `use`).',
      L('macro_rules! shadow {', '    () => {', '        let x = 100;', '        println!("macro {}", x);', '    };', '}', '', 'fn main() {', '    let x = 1;', '    shadow!();', '    println!("{x}");', '}'),
      'macro 100\n1',
    ),
    explainCE(
      'A macro must be defined before it is used',
      'Unlike functions, `macro_rules!` macros are expanded in file order: a use above the definition is an error, "cannot find macro `hello` in this scope", with no E-code. Move the definition up (or put it in a module marked `#[macro_use]`). The message also notes that the macro "is defined later", which points at the fix.',
      mcOrder,
      { contains: 'cannot find macro', line: 2 },
    ),
    explain(
      'Derive, attribute and function-like proc macros (reading)',
      'Reading material: a procedural macro is Rust code that runs at compile time, receives the token stream of the item and returns a new one. It lives in its own crate (`proc-macro = true`), which is why the course does not build one. There are three kinds: a derive macro (`#[derive(Serialize)]` writes an impl for your struct), an attribute macro (`#[tokio::main]`, `#[route(GET, "/")]` rewrites the item it decorates) and a function-like macro (`sql!(...)`). `println!` and `vec!` are ordinary `macro_rules!` macros in std: println! expands into code that builds format arguments and writes them; derive macros write ordinary impls.',
    ),
    watch(
      'Follow the snippet. `make_struct!(P { x: i32, y: i32 })` is expanded at compile time into `struct P { x: i32, y: i32 }`: the `$(...),*` repetition produced one field per pair. `maxm!(3, 9, 4)` matches the second rule with `$x` = 3 and the rest 9, 4; it recursively asks for the larger of those and compares: 9. The braces in the second rule make the expansion one block expression, so the lets stay inside. The program shows 9 and 1 + 2 = 3.',
      '9 3',
    ),
    gotcha(
      'Unlike C preprocessor macros, an `expr` fragment is parsed as a whole expression before it is substituted, so `sq!(1 + 2)` is `(1 + 2) * (1 + 2)` = 9, not `1 + 2 * 1 + 2` = 5. That removes the classic C bug. But a macro still pastes its argument twice: `sq!(next())` would call `next()` twice. Bind the argument to a variable first (`let v = $x;`) when the expression has effects.',
      L('macro_rules! sq {', '    ($x:expr) => { $x * $x };', '}', '', 'fn main() {', '    println!("{}", sq!(1 + 2));', '}'),
      '9',
    ),
    recap(
      'macro_rules! matches its input like a match: fragments ($x:expr, $n:ident, $t:ty, $t:tt) capture syntax, $( ... ),* repeats; it runs at compile time and can write items.',
      'Macro errors have no code: "no rules expected the token" means no rule matched; "cannot find macro" means it is used before it is defined.',
      'Hygiene keeps a macro\'s names and the caller\'s names apart; expr fragments keep their precedence but are pasted wherever $x appears.',
      'Derive, attribute and function-like proc macros run Rust at compile time in their own crate (reading only here).',
    ),
  ],

  // ------------------------------------------------------------ rust-performance
  'rust-performance': [
    guess(
      'A guess first. An `Option` around a `Box` is as big as the Box itself. What do these two sizes, in bytes, show on a 64-bit machine?',
      L('use std::mem::size_of;', '', 'fn main() {', '    println!("{} {}", size_of::<Box<i32>>(), size_of::<Option<Box<i32>>>());', '}'),
      ['8 and 16', '8 and 8', '4 and 8', '8 and 9'],
      1,
      'A Box is never null, so the all-zero pointer is free to mean `None`: the compiler stores the tag in that "niche" and Option<Box<T>> costs nothing extra. The same trick makes `Option<&T>` and `Option<NonZeroU32>` the size of their payloads. An `Option<u32>` has no spare bit pattern, so it needs a separate tag and doubles to 8 bytes.',
      '8 8',
    ),
    explain(
      'Measure first, and debug versus release',
      'Reading material plus a rule: do not optimise by guesswork. `cargo run` builds a debug profile (no optimisation, overflow checks, fast to compile) and `cargo run --release` builds an optimised one, often 10 to 100 times faster for numeric code; always measure in release. Find where time goes with a profiler or a benchmark tool (`cargo bench`, the criterion crate, `perf`, flamegraphs) before changing anything, and re-measure after. Algorithms and data layout matter far more than micro-tweaks.',
    ),
    explain(
      'Allocation: with_capacity, &str and Cow',
      'Heap allocation is the common hidden cost: every `String`, `Vec` growth and `clone()` may allocate. Reserve room when you know the size (`Vec::with_capacity(n)`), take `&str` and `&[T]` instead of `String` and `Vec` in parameters, and clone only when you need ownership. `Cow<str>` (clone on write) borrows when it can and allocates only when the text must change, which suits functions that usually return their input unchanged.',
      perfSnippet,
      'true true two_words\n8 8 8\n1 true',
    ),
    explain(
      'Zero-cost iterators and bounds checks',
      'Iterator chains compile to the same machine code as a hand-written loop ("zero-cost abstractions"): `iter().sum()` has no index, so there is never a bounds check per item, and the compiler can vectorise it. Indexing `v[i]` checks `i < len` each time; the optimiser often removes the check, but a check it keeps can block other optimisations. Small functions are inlined automatically; `#[inline]` is a hint for cross-crate calls. Prefer the iterator form, check with a benchmark before replacing it.',
      L('fn main() {', '    let v: Vec<u64> = (1..=1000).collect();', '    let mut by_index = 0;', '    for i in 0..v.len() {', '        by_index += v[i];', '    }', '    let by_iter: u64 = v.iter().sum();', '    println!("{} {}", by_index, by_iter == by_index);', '}'),
      { lints: 'clippy', output: '500500 true', warnings: ['clippy::needless_range_loop'] },
    ),
    explain(
      'Sizes and layout: size_of and niches',
      '`std::mem::size_of::<T>()` tells the size of a type in bytes. The compiler adds padding so fields are aligned, and may reorder fields of a normal struct to save space: `(u8, u32)` is 8 bytes, not 5. A smaller type means more fit in a cache line, which is often what really makes code fast. A niche is a bit pattern that a type can never hold (null for `&T` and `Box<T>`, 0 for `NonZeroU32`, invalid values of a `bool` or an enum): the compiler uses it to store an `Option` tag for free.',
      L('use std::mem::size_of;', '', 'fn main() {', '    println!("{} {}", size_of::<char>(), size_of::<[u8; 3]>());', '    println!("{} {}", size_of::<(u8, u32)>(), size_of::<Option<u32>>());', '    println!("{} {}", size_of::<&u8>(), size_of::<Option<&u8>>());', '}'),
      '4 3\n8 8\n8 8',
    ),
    watch(
      'Follow the snippet. `clean("plain")` has no space, so it returns the borrowed input: no allocation, and `matches!(a, Cow::Borrowed(_))` is true. `clean("two words")` must change the text, so it allocates a new String (Owned) with the underscore, and the third value shows it. Then the sizes: u64 is 8 bytes, and because of the niche an `Option<Box<i32>>` is 8 as well. Last, a vector made with capacity 100 holds one item but has room for 100 without reallocating.',
      'true true two_words\n8 8 8\n1 true',
    ),
    gotcha(
      'Clippy\'s perf group catches common waste. Here `vec![3, 1, 2]` allocates on the heap although the data is only read, and Clippy says `useless_vec`: use an array, `[3, 1, 2]`, which lives on the stack. The program compiles and shows the same answer either way; the lint is about cost, not correctness. Another perf lint is `manual_memcpy`; `needless_collect` and `redundant_clone` exist too, but sit in the opt-in nursery group (false positives).',
      pfVec,
      { lints: 'clippy', output: '6', warnings: ['clippy::useless_vec'] },
    ),
    recap(
      'Measure in a release build with a benchmark or profiler before optimising; algorithms and data layout beat micro-tweaks.',
      'Avoid needless allocation: with_capacity, &str and &[T] parameters, clone only when needed, Cow to borrow when unchanged.',
      'Iterator chains compile to loops (zero-cost) and avoid per-item bounds checks; size_of shows layout, and niches make Option<Box<T>> and Option<&T> free.',
      'Clippy\'s perf lints (useless_vec, manual_memcpy) point at waste.',
    ),
  ],
};
