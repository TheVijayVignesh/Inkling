// Rust Chapter 8 · Expert Rust: checks for rust-unsafe-ub, rust-macros, rust-performance. See ch0a.mjs for the key rules. Undefined behaviour is never
// tested by its output: the unsafe checks use programs rustc rejects (E0133), sound programs that run, and one docs-verified claim (UNVERIFIED.json).
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { unsafeSnippet, macrosSnippet, perfSnippet } from '../steps/ch8.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// unsafe
const ubPtr = L('fn main() {', '    let n = 7;', '    let p = &n as *const i32;', '    let v = *p;', '    println!("{v}");', '}');
const ubCall = L('unsafe fn twice(n: i32) -> i32 { n * 2 }', '', 'fn main() {', '    println!("{}", twice(4));', '}');
const ubArr = L('fn main() {', '    let arr = [10, 20, 30];', '    let p = arr.as_ptr();', '    // SAFETY: 1 and 2 are inside the array, which is alive.', '    unsafe { println!("{} {}", *p.add(1), *p.add(2)); }', '}');
// macros
const mcAdd = L('macro_rules! add {', '    ($x:expr) => { $x };', '}', 'fn main() {', '    println!("{}", add!(1, 2));', '}');
const mcMatch = (call) => L('#![allow(unused_macros)]', 'macro_rules! m {', '    ($a:expr, $($b:expr),+) => { 1 };', '}', 'fn main() {', `    println!("{}", ${call});`, '}');
const mcIdent = L('macro_rules! make_fn {', '    ($name:ident) => { fn $name() -> i32 { 42 } };', '}', 'make_fn!(answer);', 'fn main() {', '    println!("{}", answer());', '}');
// performance
const sizeProg = (cond) => main(`println!("{}", ${cond});`);
const vecBefore = L('fn main() {', '    let v = vec![5, 6, 7];', '    let total: i32 = v.iter().sum();', '    println!("{total}");', '}');

export default [
  // ------------------------------------------------------------ rust-unsafe-ub
  {
    concept: 'rust-unsafe-ub',
    lesson: {
      mentalModel:
        'unsafe does not turn checks off; it unlocks five operations the compiler cannot verify: dereference a raw pointer, call an unsafe fn, access or modify a mutable static, implement an unsafe trait, and read union fields (each outside unsafe is E0133). Undefined behaviour means a rule the compiler relies on was broken (aliasing &mut, invalid values, out-of-bounds or use-after-free access, data races), so anything can happen and its output is never a reliable result; safe Rust cannot cause it. Keep unsafe small, wrap it in a safe function whose checks make the contract hold for every caller, write a SAFETY comment at each use, and test with Miri. Edition 2024 denies references to a static mut.',
      snippet: unsafeSnippet,
      gotcha: 'Calling an unsafe fn from safe code is E0133; unsafe { } takes on the contract, it does not remove it.',
    },
    questions: [
      po('a', 1, 'Creating a raw pointer is safe; reading through it is the unsafe part. What does this program show?', L('fn main() {', '    let mut n = 5;', '    let p = &mut n as *mut i32;', '    // SAFETY: p points to the live local n.', '    unsafe { *p *= 3; }', '    println!("{n}");', '}'), ['The write goes through the pointer to n itself.', 'Multiply the original 5.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0133). On which line does it report the unsafe operation?', ubPtr),
        ['Line 2, where n is made', 'Line 3, where the pointer is made', 'Line 5, the println!', 'Line 4, the dereference'],
        3,
        ['Making a raw pointer is safe.', 'Which line reads through the pointer?'],
        { checks: [rejects(ubPtr, 'E0133', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because an unsafe function is called from safe code. Which error code does it report? (Answer like E0000.)', ubCall),
        ['E0133'],
        'text',
        ['The message says the call requires an unsafe block.', 'The same code as for dereferencing a raw pointer.'],
        { checks: [rejects(ubCall, 'E0133', 4)] },
      ),
      po('d', 2, 'Pointer arithmetic stays inside the array here. What does this program show?', ubArr, ['p points at the first item; add moves by whole items.', 'Index 1 and index 2 are 20 and 30.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0133). Which one line should change so that it shows 7? (The pointer is valid and alive.)',
        ubPtr,
        [4],
        { line: 4, text: '    let v = unsafe { *p };' },
        '7',
        ['The dereference must be in an unsafe context.', 'An unsafe block can be an expression.'],
      ),
      fb('f', 3, 'Fill the blank with the pointer method that moves forward by whole items.', L('fn main() {', '    let arr = [1, 2, 3];', '    let p = arr.as_ptr();', '    // SAFETY: 2 is inside the array.', '    println!("{}", unsafe { *p.___(2) });', '}'), [['add']], '3', ['It does arithmetic on the pointer.', 'The method is named after addition.']),
      multi(
        'g',
        3,
        'Which of these are among the five unsafe superpowers? (The Rust Book, "Unsafe Rust".)',
        ['Dereference a raw pointer', 'Call an unsafe function or method', 'Turn off the borrow checker inside the block', 'Access or modify a mutable static variable', 'Implement an unsafe trait', 'Skip bounds checks on slice indexing'],
        [0, 1, 3, 4],
        ['The borrow checker still runs inside unsafe blocks.', 'The list has five entries; one of them, union fields, is not offered here, and two of the choices are not on it.'],
        { engine: 'docs', docs: 'https://doc.rust-lang.org/book/ch20-01-unsafe-rust.html', claim: 'Unsafe Rust lets you dereference a raw pointer, call an unsafe function or method, access or modify a mutable static variable, implement an unsafe trait, and access fields of a union; it does not turn off the borrow checker.' },
      ),
      multi(
        'h',
        4,
        'Which of these are undefined behaviour if the code is executed? (The Rust Reference, "Behavior considered undefined".)',
        ['Turning the byte 2 into a bool with transmute', 'Reading element 10 of a three-item Vec with v[10]', 'Adding 1 to u8::MAX in a debug build', 'Reading through a raw pointer to a local whose scope has ended', 'Two threads writing the same non-atomic static mut with no synchronisation', 'Calling i32::MAX.wrapping_add(1)'],
        [0, 3, 4],
        ['A panic is defined behaviour: the program stops in a way the language describes.', 'Invalid values, dangling pointers and data races are on the Reference list.'],
        { engine: 'docs', docs: 'https://doc.rust-lang.org/reference/behavior-considered-undefined.html', claim: 'Behavior considered undefined includes data races, accessing a dangling or misaligned place through a pointer, and producing an invalid value such as a bool that is not 0 or 1 (also through transmute). Out-of-bounds safe indexing panics, and integer overflow panics in a debug build or wraps (wrapping_add wraps): none of those is undefined behaviour.' },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-macros
  {
    concept: 'rust-macros',
    lesson: {
      mentalModel:
        'A macro_rules! macro is a list of rules matched like a match: fragments such as $x:expr, $n:ident, $t:ty and $t:tt capture syntax, and $( ... ),* repeats a pattern. It runs at compile time and can write items a function cannot. Macros are hygienic (their names and the caller\'s never clash), may recurse, are expanded in file order (used before defined: "cannot find macro"), and report "no rules expected the token" when no rule matches; macro errors have no E-code. An expr fragment keeps its precedence but is pasted wherever $x appears. Procedural macros (derive, attribute, function-like) run Rust at compile time in their own crate.',
      snippet: macrosSnippet,
      gotcha: 'An expr fragment is pasted wherever $x appears: sq!(next()) would call next() twice.',
    },
    questions: [
      po('a', 1, 'A repetition expands once per matched item. What does this program show?', L('macro_rules! total {', '    ($($x:expr),*) => { 0 $(+ $x)* };', '}', 'fn main() {', '    println!("{} {}", total!(1, 2, 3), total!());', '}'), ['The expansion adds each item to 0.', 'With no items only the 0 remains.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program. On which line does it report that no rule matches?', mcAdd),
        ['Line 1, the macro', 'Line 2, the rule', 'Line 5, the call', 'Line 4, main'],
        2,
        ['The macro definition is fine; the use does not match it.', 'Which line passes two arguments?'],
        { checks: [{ code: mcAdd, error: { contains: 'no rules expected', line: 5 } }] },
      ),
      mcq(
        'c',
        2,
        q('Which fragment specifier does the macro use to match a name such as `answer`?', mcIdent),
        ['expr', 'ty', 'tt', 'ident'],
        3,
        ['A name is not an expression or a type here.', 'Its name is short for identifier.'],
        { checks: [{ code: mcIdent, output: '42' }] },
      ),
      po('d', 2, 'Hygiene keeps a macro\'s x apart from the caller\'s x. What does this program show?', L('macro_rules! set_x {', '    () => {', '        let x = 100;', '        println!("inner {}", x);', '    };', '}', 'fn main() {', '    let x = 7;', '    set_x!();', '    println!("outer {x}");', '}'), ['The macro creates its own x.', 'The outer x is not changed by it.']),
      fix(
        'e',
        3,
        'rustc rejects this program. Which one line should change so that the macro accepts two expressions and shows 3?',
        mcAdd,
        [2],
        { line: 2, text: '    ($x:expr, $y:expr) => { $x + $y };' },
        '3',
        ['The rule must list both arguments.', 'The expansion adds them.'],
      ),
      fb('f', 3, 'Fill the blank with the repetition operator that allows zero or more items.', L('macro_rules! count {', '    ($($x:expr),___) => { 0 $(+ { let _ = $x; 1 })* };', '}', 'fn main() {', '    println!("{} {}", count!(5, 6, 7), count!());', '}'), [['*']], '3 0', ['The operator after the separator decides how many are allowed.', 'Of the three operators, + needs at least one item and ? allows at most one.']),
      multi(
        'g',
        3,
        'The macro is `macro_rules! m { ($a:expr, $($b:expr),+) => { 1 }; }`. Which calls match it?',
        ['m!(1, 2)', 'm!(1)', 'm!(1, 2, 3)', 'm!()', 'm!(1, 2,)'],
        [0, 2],
        ['The rule needs one expression, a comma and at least one more.', 'A trailing comma is not part of the pattern.'],
        {
          checks: [
            { code: mcMatch('m!(1, 2)'), output: '1' },
            { code: mcMatch('m!(1)'), error: { contains: 'unexpected end of macro invocation', line: 6 } },
            { code: mcMatch('m!(1, 2, 3)'), output: '1' },
            { code: mcMatch('m!()'), error: { contains: 'unexpected end of macro invocation', line: 6 } },
            { code: mcMatch('m!(1, 2,)'), error: { contains: 'macro invocation', line: 6 } },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-performance
  {
    concept: 'rust-performance',
    lesson: {
      mentalModel:
        'Measure in a release build with a benchmark or profiler before optimising: algorithms and data layout beat micro-tweaks. Avoid needless allocation (with_capacity, &str and &[T] parameters, clone only when needed, Cow to borrow when nothing changes). Iterator chains compile to the same code as a loop (zero-cost) and avoid per-item bounds checks. size_of shows layout: padding means (u8, u32) is 8 bytes, and niches make Option<Box<T>> and Option<&T> the size of their payload. Clippy\'s perf lints (useless_vec, manual_memcpy) point at waste; needless_collect and redundant_clone are opt-in nursery lints.',
      snippet: perfSnippet,
      gotcha: 'vec![..] for data that is only read allocates for nothing: Clippy says useless_vec.',
    },
    questions: [
      po('a', 1, 'size_of reports bytes. What does this program show on a 64-bit machine?', L('use std::mem::size_of;', '', 'fn main() {', '    println!("{} {}", size_of::<u16>(), size_of::<f64>());', '    println!("{}", size_of::<Option<&u8>>() == size_of::<&u8>());', '}'), ['A u16 is 16 bits.', 'Option<&T> uses the null pointer as None.']),
      mcq(
        'b',
        2,
        q('Cow borrows or owns depending on the input. What does this program show?', L('use std::borrow::Cow;', '', "fn shout(s: &str) -> Cow<'_, str> {", '    if s.chars().any(|c| c.is_lowercase()) { Cow::Owned(s.to_uppercase()) } else { Cow::Borrowed(s) }', '}', '', 'fn main() {', '    let a = shout("HEY");', '    let b = shout("hey");', '    println!("{} {}", matches!(a, Cow::Borrowed(_)), matches!(b, Cow::Owned(_)));', '}')),
        ['false false', 'true true', 'true false', 'false true'],
        1,
        ['Already-upper text is returned as it came.', 'Lowercase text needs a new String.'],
        { checks: [{ code: L('use std::borrow::Cow;', '', "fn shout(s: &str) -> Cow<'_, str> {", '    if s.chars().any(|c| c.is_lowercase()) { Cow::Owned(s.to_uppercase()) } else { Cow::Borrowed(s) }', '}', '', 'fn main() {', '    let a = shout("HEY");', '    let b = shout("hey");', '    println!("{} {}", matches!(a, Cow::Borrowed(_)), matches!(b, Cow::Owned(_)));', '}'), output: 'true true' }] },
      ),
      sa(
        'c',
        2,
        q('On a 64-bit machine, how many bytes is an Option<Box<i32>>? Answer with the number.', main('println!("{}", std::mem::size_of::<Option<Box<i32>>>());')),
        ['8'],
        'number',
        ['A Box is a pointer, and None can be the null pointer.', 'It is the same as the Box itself.'],
        { checks: [{ code: main('println!("{}", std::mem::size_of::<Option<Box<i32>>>());'), output: '8' }] },
      ),
      po('d', 2, 'with_capacity reserves room without adding items. What does this program show?', main('let mut v: Vec<u8> = Vec::with_capacity(50);', 'println!("{} {}", v.len(), v.capacity() >= 50);', 'v.push(1);', 'println!("{} {}", v.len(), v.capacity() >= 50);'), ['The vector starts empty.', 'Pushing one item does not need a bigger buffer.']),
      fix(
        'e',
        3,
        'Clippy flags this program (clippy::useless_vec) although it compiles. Which one line should change so that it is warning-free and still shows 18?',
        vecBefore,
        [2],
        { line: 2, text: '    let v = [5, 6, 7];' },
        { lints: 'clippy', output: '18' },
        ['The data is only read.', 'An array lives on the stack.'],
        { lints: 'clippy' },
      ),
      fb('f', 3, 'Fill the blank with the constructor that reserves room for 100 items up front.', main('let v: Vec<i32> = Vec::___(100);', 'println!("{}", v.capacity() >= 100);'), [['with_capacity']], 'true', ['The name says what the constructor does with the capacity.', 'It is two words joined by an underscore.']),
      multi(
        'g',
        3,
        'Which of these statements about type sizes on a 64-bit machine are true?',
        ['size_of::<Option<&u8>>() == size_of::<&u8>()', 'size_of::<Option<u32>>() == size_of::<u32>()', 'size_of::<char>() == 4', 'size_of::<[u8; 3]>() == 3', 'size_of::<(u8, u32)>() == 5'],
        [0, 2, 3],
        ['An Option needs a spare bit pattern to avoid a separate tag.', 'Padding aligns the u32.'],
        { checks: ['size_of::<Option<&u8>>() == size_of::<&u8>()', 'size_of::<Option<u32>>() == size_of::<u32>()', 'size_of::<char>() == 4', 'size_of::<[u8; 3]>() == 3', 'size_of::<(u8, u32)>() == 5'].map((c, i) => ({ code: sizeProg('std::mem::' + c), output: [0, 2, 3].includes(i) ? 'true' : 'false' })) },
      ),
    ],
  },
];
