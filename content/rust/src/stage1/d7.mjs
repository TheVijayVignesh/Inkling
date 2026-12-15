// Deferred item D-7 · checks for rust-performance-deep. See ch0a.mjs for the key rules. No check depends on a clock: they use counted closure
// calls, counted allocations (the counting global allocator of the lesson), type sizes and capacity.
import { L, F, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import { allocSnippet, withAlloc } from '../steps/d7.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const searchProg = (print) => L('use std::cell::Cell;', '', 'fn main() {', '    let v: Vec<u32> = (0..1000).collect();', '    let steps = Cell::new(0);', '    let found = v.binary_search_by(|x| { steps.set(steps.get() + 1); x.cmp(&700) });', `    println!(${print});`, '}');
const scanBad = L('use std::cell::Cell;', '', 'fn main() {', '    let v: Vec<u32> = (0..1000).collect();', '    let steps = Cell::new(0);', '    let found = v.iter().position(|&x| { steps.set(steps.get() + 1); x == 700 });', '    println!("{found:?} {}", steps.get() < 20);', '}');
const mixed = L('use std::mem::size_of;', '', '#[allow(dead_code)]', '#[repr(C)]', 'struct Mixed { a: u8, b: u32, c: u16 }', '', 'fn main() {', '    println!("{}", size_of::<Mixed>());', '}');

export default [
  {
    concept: 'rust-performance-deep',
    lesson: {
      mentalModel:
        'Performance taught without a clock. A stopwatch varies with load, caches and the optimiser, so count instead: closure calls (position is O(n), binary_search_by about log2 n), allocations (a #[global_allocator] wrapping System that counts alloc and realloc), and bytes (size_of is exact; ordinary structs may be reordered to remove padding, repr(C) keeps the written order). A Vec grows geometrically, so with_capacity(n) removes the regrowth when n is known; capacity is room, not length. clone() costs one allocation per heap owner, Rc::clone none. For real timings use --release, a harness with variance, std::hint::black_box and a sampling profiler (read a flamegraph by width); lto, codegen-units and panic = "abort" are measured trade-offs, and #[inline] is a hint.',
      snippet: allocSnippet,
      gotcha: 'with_capacity(100) reserves room but the Vec is still empty: v[0] panics. Capacity is not length.',
    },
    questions: [
      po(
        'a',
        1,
        'with_capacity reserves room for 50 items. What does this program show?',
        main('let mut v: Vec<u32> = Vec::with_capacity(50);', 'let before = v.capacity();', 'for i in 0..30 { v.push(i); }', 'println!("{} {}", v.len(), v.capacity() == before);'),
        ['Thirty items fit in room for fifty.', 'A push that fits does not move the buffer or change the capacity.'],
      ),
      mcq(
        'b',
        2,
        q('This sorted Vec has 1000 items and binary_search_by looks for 700. How many times does the closure run?', searchProg('"{found:?} {}", steps.get()')),
        ['1000, one per item', 'About 500', 'About 10', 'Exactly once'],
        2,
        ['The search throws away half of the remaining range at every step.', 'How many times can 1000 be halved before one item is left?'],
        { checks: [{ code: searchProg('"{}", (8..=12).contains(&steps.get())').replace('let found', 'let _found'), output: 'true' }] },
      ),
      sa(
        'c',
        3,
        q('repr(C) keeps the fields in the written order, with padding so each field is aligned. What number does this program print?', mixed),
        ['12'],
        'text',
        ['The u32 must start at a multiple of 4.', 'The whole struct is padded up to the largest alignment, which is 4.'],
        { checks: [{ code: mixed, output: '12' }] },
      ),
      fb('d', 3, 'Fill the blank with the std::hint function that asks the optimiser not to rely on what it knows about a value.', L('use std::hint;', '', 'fn main() {', '    let total: u64 = (1..=40).sum();', '    println!("{}", hint::___(total));', '}'), [['black_box']], '820', ['It hands back the value it was given.', 'Benchmarks wrap inputs and results in it.']),
      fix(
        'e',
        4,
        'This sorted lookup must take fewer than 20 steps, so the program should show Some(700) true, but the scan takes 701 steps. Which one line should change?',
        scanBad,
        [6],
        { line: 6, text: '    let found = v.binary_search_by(|x| { steps.set(steps.get() + 1); x.cmp(&700) }).ok();' },
        'Some(700) true',
        ['The input is sorted, which a one-by-one scan cannot use.', 'Return an Option, as the next line prints one.'],
      ),
      multi(
        'f',
        4,
        'Which of these statements about measuring and building fast Rust are true? (The Cargo book, "Profiles", and the std docs for black_box and inline.)',
        ['The dev profile uses opt-level 0 and the release profile uses opt-level 3', 'A debug build gives a fair speed comparison between two designs', 'black_box hints the compiler not to assume anything about the value that passes through it', 'lto = true lets the optimiser work across crate boundaries', 'panic = "abort" keeps panics recoverable with catch_unwind', '#[inline] guarantees the function is inlined'],
        [0, 2, 3],
        ['Three of these are properties of the settings and functions named; the other three promise something they do not.', 'A hint is not an order.'],
        { engine: 'docs', docs: 'https://doc.rust-lang.org/cargo/reference/profiles.html', claim: 'In Cargo the dev profile defaults to opt-level 0 and the release profile to opt-level 3, so timing a debug build is not representative. lto enables link-time optimisation across crates. panic = "abort" ends the process instead of unwinding (catch_unwind cannot catch it). std::hint::black_box is a hint to the compiler to be pessimistic about what the value could be used for, and #[inline] is only a hint that the compiler may ignore.' },
      ),
      po(
        'g',
        4,
        'The counter N from the lesson counts allocator calls. What does this program show?',
        withAlloc('let (v, s) = (vec![1, 2, 3], vec![String::from("a"), String::from("b")]);', 'let a = N.load(Relaxed); let w = v.clone();', 'let b = N.load(Relaxed); let t = s.clone();', 'println!("{} {} {}", b - a, N.load(Relaxed) - b, w.len() + t.len());'),
        ['Cloning a Vec of integers copies one buffer.', 'Each String owns a buffer of its own.'],
      ),
      po(
        'h',
        5,
        'With this std, a String starts with room for 8 bytes and doubles when it is full. What does this program show?',
        withAlloc('let a = N.load(Relaxed); let mut s = String::new();', 'for _ in 0..10 { s.push(\'x\'); }', 'let b = N.load(Relaxed); let mut t = String::with_capacity(10);', 'for _ in 0..10 { t.push(\'x\'); }', 'println!("{} {} {}", b - a, N.load(Relaxed) - b, s.len() + t.len());'),
        ['Ten bytes do not fit in room for eight.', 'with_capacity(10) asks for exactly what is needed, once.'],
      ),
    ],
  },
];
