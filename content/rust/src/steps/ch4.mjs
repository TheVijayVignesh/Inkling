// Rust Chapter 4 · Closures and iterators: rust-closures, rust-iterators, rust-iterator-patterns. Facts follow the Rust Book ch. 13 and the std
// docs for Iterator and the closure traits (Fn, FnMut, FnOnce); codes from the error index (E0373, E0525, E0283, E0277, E0502).
import { L, guess, explain, explainCE, explainPanic, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-closures': [book('ch13-01-closures.html', 'Closures: anonymous functions that capture their environment'), std('std/ops/trait.FnOnce.html', 'FnOnce, FnMut and Fn'), errorCode('E0373', 'closure may outlive the current function'), errorCode('E0525', 'closure only implements FnOnce')],
  'rust-iterators': [book('ch13-02-iterators.html', 'Processing a series of items with iterators'), std('std/iter/trait.Iterator.html', 'the Iterator trait'), errorCode('E0283', 'type annotations needed (collect)')],
  'rust-iterator-patterns': [std('std/iter/index.html', 'std::iter'), book('ch13-04-performance.html', 'Comparing performance: loops versus iterators'), errorCode('E0502', 'a mutable borrow while borrowed')],
};

// ---------------------------------------------------------------- rust-closures
export const closuresSnippet = L(
  'fn apply<F: Fn(i32) -> i32>(f: F, x: i32) -> i32 { f(x) }',
  '',
  'fn make_adder(n: i32) -> impl Fn(i32) -> i32 {',
  '    move |x| x + n',
  '}',
  '',
  'fn main() {',
  '    let offset = 10;',
  '    let add = |x| x + offset;',
  '    let mut count = 0;',
  '    let mut bump = || { count += 1; count };',
  '    bump();',
  '    println!("{} {} {}", apply(add, 5), make_adder(3)(4), bump());',
  '    let boxed: Box<dyn Fn(i32) -> i32> = Box::new(|x| x * 2);',
  '    println!("{} {count}", boxed(21));',
  '}',
);
const clOutlive = L('fn make() -> impl Fn() -> i32 {', '    let n = 5;', '    || n + 1', '}', '', 'fn main() {', '    println!("{}", make()());', '}');
const clOnce = L('fn run<F: Fn()>(f: F) {', '    f();', '    f();', '}', '', 'fn main() {', '    let s = String::from("hi");', '    let eat = move || drop(s);', '    run(eat);', '}');

// ---------------------------------------------------------------- rust-iterators
export const iteratorsSnippet = L(
  'fn main() {',
  '    let nums = vec![1, 2, 3, 4];',
  '    let mut it = nums.iter();',
  '    println!("{:?} {:?}", it.next(), it.next());',
  '    let doubled: Vec<i32> = nums.iter().map(|n| n * 2).collect();',
  '    let total: i32 = nums.iter().sum();',
  '    let evens = nums.iter().filter(|n| **n % 2 == 0).count();',
  '    println!("{doubled:?} {total} {evens}");',
  '}',
);
const itBare = L('fn main() {', '    let nums = vec![1, 2, 3];', '    let v = nums.iter().collect();', '    println!("{}", nums.len());', '}');
const itLazy = L('fn main() {', '    let v = vec![1, 2];', '    v.iter().map(|n| n * 2);', '    println!("done");', '}');

// ---------------------------------------------------------------- rust-iterator-patterns
export const patternsSnippet2 = L(
  'fn main() {',
  '    let words = ["apple", "bob", "cat"];',
  '    let lens: Vec<usize> = words.iter().map(|w| w.len()).collect();',
  '    for (i, w) in words.iter().enumerate().filter(|(_, w)| w.len() == 3) {',
  '        println!("{i}:{w}");',
  '    }',
  '    let total = words.iter().fold(0, |acc, w| acc + w.len());',
  '    let parsed: Result<Vec<i32>, _> = "1 2 x".split(\' \').map(|s| s.parse::<i32>()).collect();',
  '    println!("{lens:?} {total} {}", parsed.is_err());',
  '    let pairs: Vec<(i32, char)> = (1..4).zip("abc".chars()).collect();',
  '    println!("{:?} {:?}", pairs, [1, 2, 3, 4].windows(2).map(|w| w[1] - w[0]).collect::<Vec<_>>());',
  '}',
);
const ipPush = L('fn main() {', '    let mut v = vec![1, 2];', '    for x in &v {', '        v.push(*x);', '    }', '    println!("{}", v.len());', '}');
const ipOverflow = L('fn main() {', '    println!("start");', '    let total: u8 = [200u8, 100].iter().sum();', '    println!("{total}");', '}');

export default {
  // ------------------------------------------------------------ rust-closures
  'rust-closures': [
    guess(
      'A guess first. A closure changes a variable of main. What does this program show?',
      L('fn main() {', '    let mut c = 0;', '    let mut inc = || c += 1;', '    inc();', '    inc();', '    println!("{c}");', '}'),
      ['0, because the closure got a copy', '1', '2', 'rustc rejects it'],
      2,
      'A closure that only changes `c` captures it by mutable reference, not by copy, so both calls update the real variable. `inc` must be declared `mut` because calling it changes its captured state. By the time of the println! the closure is no longer used, so the borrow is over and c is 2.',
      '2',
    ),
    explain(
      'A closure is an inline function that captures',
      'A closure is written `|x| x + offset`: the parameters between bars, then an expression. Unlike a function it can use variables of the surrounding code. It captures each by the lightest means that works: by shared reference if it only reads, by mutable reference if it changes, by value (a move) if it consumes. Types of the parameters are usually inferred. `move |x| ...` forces every captured variable to be moved (or copied) into the closure.',
      L('fn main() {', '    let offset = 10;', '    let add = |x| x + offset;', '    let name = String::from("Ann");', '    let greet = move || format!("hi {name}");', '    println!("{} {}", add(5), greet());', '}'),
      '15 hi Ann',
    ),
    explain(
      'Fn, FnMut, FnOnce',
      'Every closure implements one or more of three traits, by what its body does with the captured values. `Fn` only reads them (callable any number of times, even through `&`), `FnMut` changes them (needs `&mut`), `FnOnce` moves something out (callable once). Every Fn is also an FnMut and FnOnce. A function that takes a closure asks for the weakest trait it needs: `F: FnOnce()` accepts the most closures, `F: Fn()` the fewest. Every closure has its own unnamed type, so a generic `F: Fn()` is compiled once per closure; `Box<dyn Fn()>` stores different closures together.',
      L('fn twice<F: FnMut()>(mut f: F) {', '    f();', '    f();', '}', 'fn once<F: FnOnce() -> String>(f: F) -> String { f() }', '', 'fn main() {', '    let mut n = 0;', '    twice(|| n += 5);', '    let s = String::from("moved");', '    println!("{n} {}", once(move || s));', '}'),
      '10 moved',
    ),
    explainCE(
      'A closure returned from a function must own its captures',
      'The closure `|| n + 1` borrows `n`, a local of `make`, but is returned, and `n` is dropped when `make` ends: E0373, "closure may outlive the current function, but it borrows `n`". The help line says what to do: add `move`, so the closure takes its own copy of n. The same error appears when you pass a borrowing closure to `thread::spawn` (Chapter 7).',
      clOutlive,
      { code: 'E0373', line: 3 },
    ),
    watch(
      'Follow the snippet. `add` captures offset by reference and adds 10, so `apply(add, 5)` is 15. `make_adder(3)` returns a closure that owns 3 (it is `move`), and calling it with 4 gives 7. `bump` changes count and returns it: the first call (line 12) makes it 1, the call inside the println! makes it 2. The boxed closure doubles 21. The last line shows 42 and the final count, 2.',
      '15 7 2\n42 2',
    ),
    gotcha(
      'A closure that moves a captured value out can only be called once, so it is only `FnOnce`. `run` asks for `Fn` and calls its argument twice, so passing `eat` is rejected with E0525, "expected a closure that implements the `Fn` trait, but this closure only implements `FnOnce`". Change the closure so it only reads (e.g. `println!("{s}")`), or change the bound to `FnOnce` and call once. (Written inline in the call, the same mistake is reported as E0507.)',
      clOnce,
      undefined,
      { code: 'E0525', line: 8 },
    ),
    recap(
      'A closure |x| expr captures variables from where it is written: by reference, by mutable reference, or by move.',
      'Fn only reads, FnMut changes, FnOnce consumes; ask for the weakest trait a function needs.',
      '`move` copies or moves captures into the closure: required when it outlives its function (E0373).',
      'Return closures as impl Fn(..) or Box<dyn Fn(..)>; a once-only closure given to an Fn bound is E0525.',
    ),
  ],

  // ------------------------------------------------------------ rust-iterators
  'rust-iterators': [
    guess(
      'A guess first. `map` runs a closure on each item. What does this program show?',
      L('fn main() {', '    let v = vec![1, 2];', '    let _m = v.iter().map(|n| {', '        println!("saw {n}");', '        n * 2', '    });', '    println!("done");', '}'),
      ['saw 1, saw 2, then done', 'done only', 'done, then saw 1 and saw 2', 'rustc rejects it'],
      1,
      'Iterator adapters are lazy: `map` only builds a new iterator that remembers the closure. Nothing runs until something asks for items (a for loop, `collect`, `sum`, `count`, `next`). Here nothing does, so the closure never runs and only "done" is shown.',
      'done',
    ),
    explain(
      'next() and Option: the whole trait',
      'An iterator is anything with a `next()` method that returns `Some(item)` until it is finished, then `None` forever. That is the whole `Iterator` trait (`type Item; fn next(&mut self) -> Option<Self::Item>;`). A `for` loop is just a loop that calls `next` until None. Calling `next` yourself needs `let mut it`, because it changes the iterator\'s position.',
      L('fn main() {', '    let v = vec![10, 20];', '    let mut it = v.iter();', '    println!("{:?}", it.next());', '    println!("{:?}", it.next());', '    println!("{:?}", it.next());', '}'),
      'Some(10)\nSome(20)\nNone',
    ),
    explain(
      'iter, iter_mut, into_iter',
      'Collections give three ways in. `iter()` yields shared references (`&T`) and leaves the collection alone; `iter_mut()` yields `&mut T` so you can change items in place; `into_iter()` yields the values themselves and consumes the collection (it is what `for x in v` calls). `for x in &v` is `iter()`, and `for x in &mut v` is `iter_mut()`.',
      L('fn main() {', '    let mut v = vec![1, 2, 3];', '    for x in v.iter_mut() {', '        *x += 10;', '    }', '    let sum: i32 = v.iter().sum();', '    let owned: Vec<String> = v.into_iter().map(|n| n.to_string()).collect();', '    println!("{sum} {owned:?}");', '}'),
      '36 ["11", "12", "13"]',
    ),
    explain(
      'Adapters are lazy; consumers run them',
      'Adapters (`map`, `filter`, `take`, `skip`, `zip`...) take an iterator and return a new one. Consumers (`collect`, `sum`, `count`, `last`, `fold`, a for loop) pull items through the whole chain, one at a time. `collect()` builds a collection, and it must be told which (it can build a Vec, String, HashMap and more; with no target rustc reports E0283, "type annotations needed"): write `let v: Vec<_> = ...collect();` or `collect::<Vec<_>>()`.',
      iteratorsSnippet,
      'Some(1) Some(2)\n[2, 4, 6, 8] 10 2',
    ),
    watch(
      'Follow the snippet. The first two next() calls give the first two items. `map(|n| n * 2).collect()` doubles every item (n is a `&i32`, and `*` on a reference gives a number) and gathers them into the Vec the annotation asks for. `sum` adds the items: 10. `filter` keeps items for which the closure gives true (here `**n`, because filter\'s closure receives a reference to the `&i32`) and `count` counts the survivors: 2 and 4.',
      'Some(1) Some(2)\n[2, 4, 6, 8] 10 2',
    ),
    gotcha(
      'A lazy adapter whose result is thrown away does nothing, and rustc warns: `unused_must_use`, "unused `Map` that must be used" ("iterators are lazy and do nothing unless consumed"). The program below compiles and shows done, but the doubling never happened. Add a consumer, or use a for loop.',
      itLazy,
      { output: 'done', warnings: ['unused_must_use'] },
    ),
    recap(
      'An iterator is anything with next() -> Option<Item>; a for loop calls it until None.',
      'iter() gives &T, iter_mut() gives &mut T, into_iter() gives T and consumes the collection.',
      'Adapters (map, filter, take...) are lazy; consumers (collect, sum, count, for) drive them; an unconsumed adapter warns (unused_must_use).',
      'collect needs a target type: Vec<_>, String, HashMap<_, _>...',
    ),
  ],

  // ------------------------------------------------------------ rust-iterator-patterns
  'rust-iterator-patterns': [
    guess(
      'A guess first. `windows(2)` slides a window of two items along a slice. What does this program show?',
      L('fn main() {', '    let v = [1, 2, 3, 4];', '    println!("{}", v.windows(2).count());', '}'),
      ['2', '3', '4', '8'],
      1,
      'The windows are [1,2], [2,3] and [3,4]: a slice of n items has n - size + 1 windows of that size. `chunks(2)` would instead give non-overlapping pieces, [1,2] and [3,4].',
      '3',
    ),
    explain(
      'Building blocks: map, filter, enumerate, zip, chain, flat_map',
      '`enumerate()` pairs each item with its index, `zip(other)` pairs two iterators item by item (stopping at the shorter), `chain(other)` runs one after the other, `filter_map(f)` maps and drops the Nones in one step, and `flat_map(f)` maps to many items and flattens. `fold(start, |acc, x| ...)` reduces everything to one value, and `rev()` reverses (for iterators that can run backwards).',
      L('fn main() {', '    let a = [1, 2, 3];', '    let b = ["x", "y"];', '    let z: Vec<_> = a.iter().zip(b.iter()).collect();', '    let c: Vec<i32> = a.iter().chain([9].iter()).copied().collect();', '    let n: Vec<i32> = ["1", "x", "3"].iter().filter_map(|s| s.parse().ok()).collect();', '    let f: Vec<char> = ["ab", "c"].iter().flat_map(|s| s.chars()).collect();', '    println!("{z:?} {c:?} {n:?} {f:?}");', '}'),
      '[(1, "x"), (2, "y")] [1, 2, 3, 9] [1, 3] [\'a\', \'b\', \'c\']',
    ),
    explain(
      'Questions about a sequence, and your own iterator',
      '`any` and `all` answer yes or no and stop early; `find` gives the first match as an Option, `position` its index, `max` and `min` the extremes (with equal items `max` returns the last, `min` the first); `peekable` lets you look at the next item without taking it. To make your own iterator, implement `Iterator` for a struct that holds the state: write `next`, and every adapter above becomes available.',
      L('struct Count { n: u32 }', 'impl Iterator for Count {', '    type Item = u32;', '    fn next(&mut self) -> Option<u32> {', '        if self.n < 3 { self.n += 1; Some(self.n) } else { None }', '    }', '}', 'fn main() {', '    let v = [4, 8, 15, 16];', '    println!("{} {:?} {:?}", v.iter().any(|&x| x > 10), v.iter().position(|&x| x == 15), v.iter().max());', '    let s: u32 = Count { n: 0 }.map(|x| x * x).sum();', '    println!("{s}");', '}'),
      'true Some(2) Some(16)\n14',
    ),
    explain(
      'collect into Result',
      '`collect` can build a `Result<Vec<T>, E>` from an iterator of Results: it stops at the first Err and returns it, and otherwise gives Ok with all the values. The same works for Option. It turns "a list of things that may fail" into "one thing that may fail", and then `?` handles it.',
      L('fn main() {', '    let good: Result<Vec<i32>, _> = "1 2 3".split(\' \').map(|s| s.parse::<i32>()).collect();', '    let bad: Result<Vec<i32>, _> = "1 x 3".split(\' \').map(|s| s.parse::<i32>()).collect();', '    println!("{:?} {}", good, bad.is_err());', '}'),
      'Ok([1, 2, 3]) true',
    ),
    watch(
      'Follow the snippet. `map` gives the lengths 5, 3 and 3. `enumerate` numbers the words and `filter` keeps those of length 3: bob (index 1) and cat (index 2). `fold` adds the lengths from a start of 0: 11. Parsing "1 2 x" into a Result stops at the Err. `zip` pairs the numbers 1 to 3 with the letters, and `windows(2)` takes neighbouring pairs of the slice, whose differences are all 1.',
      '1:bob\n2:cat\n[5, 3, 3] 11 true\n[(1, \'a\'), (2, \'b\'), (3, \'c\')] [1, 1, 1]',
    ),
    explainPanic(
      'sum can overflow',
      '`sum` and `product` add with the item type, so a u8 total of 300 overflows. In a debug build that is a panic, "attempt to add with overflow" (the line points into the standard library); in a release build it wraps. Ask for a wider type (sum into u32 after mapping) or use `checked_add` with `try_fold`.',
      ipOverflow,
      'attempt to add with overflow',
      'start',
    ),
    gotcha(
      'The for loop holds a borrow of the vector for its whole run (`&v` is an iterator over it), so changing the vector inside the loop is E0502: "cannot borrow `v` as mutable because it is also borrowed as immutable". Collect the new items first and add them after the loop, or iterate over a copy (`v.clone()`).',
      ipPush,
      undefined,
      { code: 'E0502', line: 4 },
    ),
    recap(
      'enumerate, zip, chain, filter_map, flat_map, fold and rev combine into short, readable pipelines.',
      'any, all, find, position, max, min answer questions; windows and chunks slide over slices; peekable looks ahead.',
      'collect into Result<Vec<_>, _> stops at the first Err; sum can overflow like any addition.',
      'You cannot change a collection while a loop over it runs (E0502); implementing Iterator gives all the adapters for free.',
    ),
  ],
};
