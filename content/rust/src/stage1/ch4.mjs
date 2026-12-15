// Rust Chapter 4 · Closures and iterators: checks for rust-closures, rust-iterators, rust-iterator-patterns. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { closuresSnippet, iteratorsSnippet, patternsSnippet2 } from '../steps/ch4.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// closures
const clBorrow = L('fn counter() -> impl FnMut() -> u32 {', '    let mut n = 0;', '    || { n += 1; n }', '}', '', 'fn main() {', '    let mut c = counter();', '    println!("{} {}", c(), c());', '}');
const runProg = (...body) => L('#![allow(unused_variables, unused_mut)]', 'fn run<F: Fn()>(f: F) { f(); }', 'fn main() {', ...body.map((l) => '    ' + l), '}');
const onceFix = L('fn run<F: Fn()>(f: F) {', '    f();', '    f();', '}', '', 'fn main() {', '    let name = String::from("Ada");', '    let show = move || { let n = name; println!("{n}"); };', '    run(show);', '}');
// iterators
const bareCollect = L('fn main() {', '    let words = vec!["a", "b"];', '    let copy = words.iter().collect();', '    println!("{}", words.len());', '}');
const refCollect = L('fn main() {', '    let nums = vec![1, 2, 3];', '    let copy: Vec<i32> = nums.iter().collect();', '    println!("{:?}", copy);', '}');
const lazyProg = (chain, tail = '') => L('fn main() {', '    let v = vec![1];', `    let _r = ${chain};`, ...(tail ? [tail] : []), '}');
// patterns
const growLoop = L('fn main() {', '    let mut names = vec![String::from("a")];', '    for n in &names {', '        names.push(n.clone());', '    }', '    println!("{}", names.len());', '}');

export default [
  // ------------------------------------------------------------ rust-closures
  {
    concept: 'rust-closures',
    lesson: {
      mentalModel:
        'A closure |x| expr is an inline function that captures variables from where it is written: by shared reference if it only reads, by mutable reference if it changes them, by move if it consumes them; `move` forces captures to be moved or copied in. Fn only reads its captures (callable through &), FnMut changes them (needs &mut), FnOnce consumes them (callable once): a function should ask for the weakest trait it needs. A closure that outlives its function must own its captures (E0373); a once-only closure given to an Fn bound is E0525. Return closures as impl Fn(..) or Box<dyn Fn(..)>.',
      snippet: closuresSnippet,
      gotcha: 'A closure that moves a captured value out is FnOnce only: passing it where Fn is required is E0525.',
    },
    questions: [
      po('a', 1, 'A closure reads a variable of main. What does this program show?', main('let rate = 3;', 'let triple = |x| x * rate;', 'println!("{} {}", triple(4), triple(10));'), ['The closure uses rate every time it is called.', 'Multiply each argument by 3.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0373). On which line does it report the closure that borrows a local?', clBorrow),
        ['Line 2, where n is made', 'Line 7, where counter is called', 'Line 8, the println!', 'Line 3, the closure'],
        3,
        ['The closure is the thing that borrows n.', 'n is dropped when counter returns.'],
        { checks: [rejects(clBorrow, 'E0373', 3)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the closure moves a String out, so it is not Fn. Which error code does it report? (Answer like E0000.)', onceFix.replace('let n = name; println!("{n}");', 'drop(name);')),
        ['E0525'],
        'text',
        ['The message says the closure only implements FnOnce.', 'Calling it a second time would use a moved value.'],
        { checks: [rejects(onceFix.replace('let n = name; println!("{n}");', 'drop(name);'), 'E0525', 8)] },
      ),
      po('d', 2, 'move gives the closure its own copy. What does this program show?', main('let mut n = 1;', 'let mut add = move || { n += 10; n };', 'println!("{} {}", add(), add());', 'println!("{n}");'), ['The closure changes its own copy of n.', 'The copy keeps its value between calls.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0373). Which one line should change so that it shows 6?',
        L('fn make() -> impl Fn() -> i32 {', '    let n = 5;', '    || n + 1', '}', '', 'fn main() {', '    println!("{}", make()());', '}'),
        [3],
        { line: 3, text: '    move || n + 1' },
        '6',
        ['The closure has to own what it uses.', 'One keyword goes in front of the bars.'],
      ),
      fb('f', 3, 'Fill the blank with the closure trait that allows the closure to change its captured count.', L('fn twice<F: ___()>(mut f: F) {', '    f();', '    f();', '}', '', 'fn main() {', '    let mut count = 0;', '    twice(|| count += 1);', '    println!("{count}");', '}'), [['FnMut']], '2', ['The closure changes its capture and is called more than once.', 'It is not the strictest trait, nor the loosest.']),
      multi(
        'g',
        3,
        'With `fn run<F: Fn()>(f: F) { f(); }`, which snippets (inside fn main) compile?',
        ['let n = 1; let f = || println!("{n}"); run(f);', 'let mut c = 0; let f = || c += 1; run(f);', 'let s = String::from("a"); let f = move || drop(s); run(f);', 'let s = String::from("a"); let f = move || println!("{s}"); run(f);', 'let f = || {}; run(f);'],
        [0, 3, 4],
        ['Fn closures only read what they capture.', 'Changing or consuming a capture makes the closure FnMut or FnOnce.'],
        {
          checks: [
            { code: runProg('let n = 1;', 'let f = || println!("{n}");', 'run(f);'), output: '1' },
            rejects(runProg('let mut c = 0;', 'let f = || c += 1;', 'run(f);'), 'E0525', 5),
            rejects(runProg('let s = String::from("a");', 'let f = move || drop(s);', 'run(f);'), 'E0525', 5),
            { code: runProg('let s = String::from("a");', 'let f = move || println!("{s}");', 'run(f);'), output: 'a' },
            { code: runProg('let f = || {};', 'run(f);', 'println!("ok");'), output: 'ok' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-iterators
  {
    concept: 'rust-iterators',
    lesson: {
      mentalModel:
        'An iterator is anything with next() -> Option<Item>, Some until it is finished and None after; a for loop calls it until None. iter() yields &T, iter_mut() yields &mut T and into_iter() yields T and consumes the collection. Adapters (map, filter, take...) are lazy and only build a new iterator; consumers (collect, sum, count, for) pull the items through the chain, and an adapter nobody consumes gives the unused_must_use warning. collect needs a target type (E0283 without one) and cannot build Vec<i32> from &i32 items (E0277).',
      snippet: iteratorsSnippet,
      gotcha: 'An adapter that is never consumed does nothing: rustc warns unused_must_use.',
    },
    questions: [
      po('a', 1, 'next() hands out items one at a time. What does this program show?', main('let v = vec![5, 6];', 'let mut it = v.iter();', 'it.next();', 'println!("{:?} {:?} {:?}", it.next(), it.next(), v.len());'), ['The first call is made and its result thrown away.', 'The iterator is finished after the second item.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report the problem?', refCollect),
        ['Line 3, the collect', 'Line 2, the vector', 'Line 4, the println!', 'Line 1, main'],
        0,
        ['iter() yields references, and the target holds numbers.', 'The conversion is requested where collect is called.'],
        { checks: [rejects(refCollect, 'E0277', 3)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because it does not know what collect should build. Which error code does it report? (Answer like E0000.)', bareCollect),
        ['E0283'],
        'text',
        ['rustc cannot choose between the collections collect can build.', 'A vector, a set and a string could all be built here.'],
        { checks: [rejects(bareCollect, 'E0283', 3)] },
      ),
      po('d', 2, 'iter_mut lets a loop change the items. What does this program show?', main('let mut v = vec![1, 2, 3];', 'for x in v.iter_mut() {', '    *x *= 2;', '}', 'let total: i32 = v.iter().sum();', 'println!("{:?} {}", v, total);'), ['Each item is doubled in place.', 'The sum is taken after the loop.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0277). Which one line should change so that it shows [1, 2, 3]?',
        refCollect,
        [3],
        { line: 3, text: '    let copy: Vec<i32> = nums.iter().copied().collect();' },
        '[1, 2, 3]',
        ['The items are references; the vector wants numbers.', 'An adapter turns &i32 into i32 for Copy types.'],
      ),
      fb('f', 3, 'Fill the blank with the consumer that adds all the items.', main('let nums = vec![4, 5, 6];', 'let total: i32 = nums.iter().___();', 'println!("{total}");'), [['sum']], '15', ['A consumer, not an adapter.', 'It needs the type annotation on total.']),
      multi(
        'g',
        3,
        'Each chain is built on `v.iter()` with a closure that prints "saw". Which of them print saw when the program runs?',
        ['map(show), never consumed', 'map(show).count()', 'filter(show), never consumed', 'map(show).collect::<Vec<_>>()', 'for_each(show)'],
        [1, 3, 4],
        ['Adapters are lazy.', 'Consumers and for_each pull the items through.'],
        {
          checks: [
            { code: lazyProg('v.iter().map(|n| { println!("saw"); *n })', '    println!("end");'), output: 'end' },
            { code: lazyProg('v.iter().map(|n| { println!("saw"); *n }).count()', '    println!("end");'), output: 'saw\nend' },
            { code: lazyProg('v.iter().filter(|_| { println!("saw"); true })', '    println!("end");'), output: 'end' },
            { code: lazyProg('v.iter().map(|n| { println!("saw"); *n }).collect::<Vec<_>>()', '    println!("end");'), output: 'saw\nend' },
            { code: lazyProg('v.iter().for_each(|_| println!("saw"))', '    println!("end");'), output: 'saw\nend' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-iterator-patterns
  {
    concept: 'rust-iterator-patterns',
    lesson: {
      mentalModel:
        'enumerate, zip, chain, filter_map, flat_map, fold and rev combine into short pipelines; any, all, find, position, max and min answer questions; windows(n) and chunks(n) slide over slices; peekable looks ahead; implementing Iterator for your own struct gives every adapter for free. collect can build Result<Vec<T>, E> from an iterator of Results and stops at the first Err. sum can overflow like any addition (a panic in debug builds). A loop over a collection borrows it, so changing it inside the loop is E0502.',
      snippet: patternsSnippet2,
      gotcha: 'You cannot push to a Vec while a for loop over it runs (E0502).',
    },
    questions: [
      po('a', 1, 'filter_map maps and drops the Nones. What does this program show?', main('let words = ["4", "x", "7"];', 'let nums: Vec<i32> = words.iter().filter_map(|s| s.parse().ok()).collect();', 'println!("{:?} {}", nums, nums.len());'), ['parse gives an Err for x, and ok() turns that into None.', 'Only the numbers remain.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0502). On which line does it report the push?', growLoop),
        ['Line 3, the loop header', 'Line 5, the closing brace', 'Line 4, the push', 'Line 6, the println!'],
        2,
        ['The loop borrows the vector while it runs.', 'The mutable borrow is requested by push.'],
        { checks: [rejects(growLoop, 'E0502', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the vector is changed inside a loop over it. Which error code does it report? (Answer like E0000.)', growLoop),
        ['E0502'],
        'text',
        ['push needs a mutable borrow while the loop holds a shared one.', 'The same code as for holding &v[0].'],
        { checks: [rejects(growLoop, 'E0502', 4)] },
      ),
      po('d', 2, 'zip stops at the shorter side and chain joins. What does this program show?', main('let a = [1, 2, 3];', 'let b = [10, 20];', 'let z: Vec<i32> = a.iter().zip(b.iter()).map(|(x, y)| x + y).collect();', 'let c: Vec<i32> = a.iter().chain(b.iter()).copied().collect();', 'println!("{:?} {:?}", z, c);'), ['zip pairs 1 with 10 and 2 with 20.', 'chain appends b after a.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0502). Which one line should change so that it shows 2?',
        growLoop,
        [3],
        { line: 3, text: '    for n in names.clone() {' },
        '2',
        ['Loop over something that is not the vector itself.', 'A copy can be iterated while the original is changed.'],
      ),
      fb('f', 3, 'Fill the blank with the adapter that parses each word as a number and keeps only the words that parsed, in one step.', main('let words = ["4", "x", "9"];', 'let nums: Vec<i32> = words.iter().___(|w| w.parse().ok()).collect();', 'println!("{:?}", nums);'), [['filter_map', 'flat_map']], '[4, 9]', ['The closure returns an Option; one adapter keeps the Some values and unwraps them.', 'Its name joins the two adapters you would otherwise chain.']),
      po(
        'g',
        3,
        'Your own iterator gets every adapter. What does this program show?',
        L('struct Count { n: u32 }', 'impl Iterator for Count {', '    type Item = u32;', '    fn next(&mut self) -> Option<u32> {', '        if self.n < 3 { self.n += 1; Some(self.n) } else { None }', '    }', '}', 'fn main() {', '    let a = Count { n: 0 };', '    let b = Count { n: 1 };', '    let v: Vec<u32> = a.zip(b).map(|(x, y)| x * y).collect();', '    println!("{v:?}");', '}'),
        ['a gives 1, 2, 3 and b gives 2, 3.', 'zip stops at the shorter one.'],
      ),
      po(
        'h',
        4,
        'Adapters stop where their rule says. What does this program show?',
        main('let v = vec![3, 8, 1, 9, 4, 7];', 'let a: Vec<i32> = v.iter().skip(1).step_by(2).copied().collect();', 'let b = v.iter().rev().take_while(|&&x| x > 3).count();', 'let c = v.iter().fold(0, |acc, &x| if x > acc { x } else { acc });', 'let d = v.chunks(4).map(|c| c.len()).collect::<Vec<_>>();', 'println!("{a:?} {b} {c} {d:?}");'),
        ['skip(1) drops the 3, then step_by(2) keeps every second item of the rest.', 'take_while stops at the first item that fails, here 1, and chunks(4) leaves a short last chunk.'],
      ),
    ],
  },
];
