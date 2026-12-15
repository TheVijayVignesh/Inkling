// Deferred item D-7 · rust-performance-deep: performance taught with output that is the same on every run. No timings anywhere: operation
// counts (closure calls), allocation counts (a counting #[global_allocator]), type sizes (size_of) and capacity growth. Facts follow the Rust
// Performance Book, the std docs (alloc::GlobalAlloc, hint::black_box, Vec, mem::size_of), the Reference (type layout) and the Cargo book
// (profiles). Capacity and allocation numbers are what the pinned std does (rustc 1.97.1), not language guarantees; the text says so.
import { L, guess, explain, watch, gotcha, recap, std, reference } from '../lib.mjs';

export const sources = {
  'rust-performance-deep': [{ title: 'The Rust Performance Book', url: 'https://nnethercote.github.io/perf-book/' }, std('std/alloc/trait.GlobalAlloc.html', 'GlobalAlloc'), std('std/hint/fn.black_box.html', 'hint::black_box'), reference('type-layout.html', 'Type layout')],
};

/** The counting allocator, ten lines; every allocation program is this prelude plus a main of at most eight lines. */
export const allocPrelude = [
  'use std::{alloc::{GlobalAlloc, Layout, System}, sync::atomic::{AtomicUsize, Ordering::Relaxed}};',
  'static N: AtomicUsize = AtomicUsize::new(0);',
  'struct Count;',
  'unsafe impl GlobalAlloc for Count {',
  '    unsafe fn alloc(&self, l: Layout) -> *mut u8 { N.fetch_add(1, Relaxed); unsafe { System.alloc(l) } }',
  '    unsafe fn realloc(&self, p: *mut u8, l: Layout, n: usize) -> *mut u8 { N.fetch_add(1, Relaxed); unsafe { System.realloc(p, l, n) } }',
  '    unsafe fn dealloc(&self, p: *mut u8, l: Layout) { unsafe { System.dealloc(p, l) } }',
  '}',
  '#[global_allocator]',
  'static G: Count = Count;',
];
export const withAlloc = (...main) => L(...allocPrelude, 'fn main() {', ...main.map((l) => '    ' + l), '}');

export const growProg = L(
  'fn main() {',
  '    let mut v: Vec<i32> = Vec::new();',
  '    let mut caps = vec![v.capacity()];',
  '    for i in 0..20 {',
  '        v.push(i);',
  '        if v.capacity() != *caps.last().unwrap() { caps.push(v.capacity()); }',
  '    }',
  '    println!("{:?}", caps);',
  '}',
);

export const stepsProg = L(
  'use std::cell::Cell;',
  '',
  'fn main() {',
  '    let v: Vec<u32> = (0..1000).collect();',
  '    let steps = Cell::new(0);',
  '    let hit = v.iter().position(|&x| { steps.set(steps.get() + 1); x == 999 });',
  '    let lin = steps.replace(0);',
  '    let pos = v.binary_search_by(|x| { steps.set(steps.get() + 1); x.cmp(&999) });',
  '    println!("{hit:?} {lin} {pos:?} {}", steps.get());',
  '}',
);

export const allocSnippet = withAlloc(
  'let a = N.load(Relaxed);',
  'let v: Vec<i32> = (0..100).collect();',
  'let b = N.load(Relaxed);',
  'let mut w = Vec::new();',
  'for i in 0..100 { w.push(i); }',
  'println!("{} {} {}", b - a, N.load(Relaxed) - b, v.len() + w.len());',
);

export const cloneProg = withAlloc(
  'let v = vec![String::from("a"), String::from("b"), String::from("c")];',
  'let a = N.load(Relaxed); let w = v.clone();',
  'let b = N.load(Relaxed); let r = std::rc::Rc::new(v);',
  'let c = N.load(Relaxed); let r2 = r.clone();',
  'println!("{} {} {}", b - a, N.load(Relaxed) - c, w.len() + r2.len());',
);

export const layoutProg = L(
  'use std::mem::size_of;',
  '#[allow(dead_code)]',
  'struct Reordered { a: u8, b: u32, c: u8 }',
  '#[allow(dead_code)]',
  '#[repr(C)]',
  'struct InOrder { a: u8, b: u32, c: u8 }',
  'fn main() {',
  '    println!("{} {}", size_of::<Reordered>(), size_of::<InOrder>());',
  '    println!("{} {}", size_of::<Vec<u8>>(), size_of::<[u8; 100]>());',
  '}',
);

export const capLenProg = L('fn main() {', '    let mut v: Vec<u32> = Vec::with_capacity(100);', '    println!("{} {}", v.len(), v.capacity() >= 100);', '    v[0] = 1;', '}');

export default {
  'rust-performance-deep': [
    guess(
      'A guess first. A Vec starts empty and 20 integers are pushed one at a time. The program records every value the capacity takes. What does it show?',
      growProg,
      ['[0, 4, 8, 16, 32]', '[0, 20]', 'one capacity per push: 0, 1, 2, 3, up to 20', '[0, 5, 10, 15, 20]'],
      0,
      'A Vec does not grow by one: when it is full it asks for roughly double the room, so the number of growths is logarithmic in the length and the cost per push stays small on average. The first jump is to 4 for this item size. The exact numbers are what the pinned standard library does, not a promise of the language; the guarantee is only "amortised constant time". `Vec::with_capacity(n)` skips all the steps when you know n.',
      '[0, 4, 8, 16, 32]',
    ),
    explain(
      'Count the work instead of timing it',
      'A stopwatch measures the machine as well as your code: load, caches, clock speed and the optimiser change the number from run to run, so it cannot be a lesson or a test. Counts do not wobble: how often a closure ran, how many bytes a type takes, how often the allocator was called. This program counts comparisons. `position` looks at items one by one, so the last of 1000 costs 1000 checks. `binary_search_by` (sorted input only) halves the range each time and needs 11 here (about log2 of 1000; the exact count belongs to this std\'s implementation). That is O(n) against O(log n), visible without a clock.',
      stepsProg,
      'Some(999) 1000 Ok(999) 11',
    ),
    explain(
      'Count allocations with a global allocator',
      'Allocation is often the real cost of a loop. `#[global_allocator]` replaces the program\'s allocator; a wrapper around `System` that bumps an atomic counter in `alloc` and `realloc` counts every request. `collect` from a range knows its length and asks once. A `push` loop starts small and doubles: with this std, one allocation plus five reallocations for 100 items. Use `Vec::with_capacity(n)` when you know n. Implementing `GlobalAlloc` is unsafe because the allocator must honour the layouts it is given.',
      allocSnippet,
      '1 6 200',
    ),
    explain(
      'Clone cost, counted',
      '`clone()` of a `Vec<String>` is not one copy: it allocates the outer buffer and then one buffer per String, so three strings cost four allocations. Cloning an `Rc` allocates nothing, it adds one to a counter. Cost follows the number of owners of heap memory, not the number of lines. In a hot loop reach for a borrow, an `Rc` or a `Cow` before `clone()`, and use `clone_from` to let an existing value reuse its buffer.',
      cloneProg,
      '4 0 6',
    ),
    explain(
      'Layout: sizes are exact numbers',
      '`size_of` gives the same answer on every run, so it is the other counting tool. The compiler may reorder the fields of an ordinary struct to remove padding, so `u8, u32, u8` takes 8 bytes with this rustc (the default layout is unspecified, so another compiler version may choose differently). `#[repr(C)]` keeps the written order and needs 12: three bytes of padding before the u32 and three at the end so that arrays stay aligned. A `Vec` is always three words (24 bytes on a 64-bit machine) wherever its items live. Smaller data means more of it fits in cache, which is where many speed differences come from.',
      layoutProg,
      '8 12\n24 100',
    ),
    explain(
      'When you do need time: profiles, black_box, inline',
      'Build with `--release`: the dev profile has `opt-level = 0`. Add `lto = true`, `codegen-units = 1` or `panic = "abort"` under `[profile.release]` only after measuring, because they trade compile time or behaviour for speed. Benchmark with a harness that repeats and reports variance (criterion through `cargo bench`; the built-in `#[bench]` needs nightly), and wrap inputs and results in `std::hint::black_box` so the optimiser is discouraged from deleting work it proves unused (the docs call it best effort, not a guarantee). `#[inline]` is a hint, not an order. For a number that does not move with machine load, count instructions (callgrind-style tools).',
    ),
    explain(
      'Reading a flamegraph',
      'A sampling profiler (perf, Instruments, cargo flamegraph) stops the program many times a second and records the call stack. In a flamegraph the width of a box is its share of the samples: that function and everything it called. The box on top with nothing above it is where time was spent itself. Look for wide plateaus, not tall towers (tall only means deep calls). Fix the widest one, then profile again, because the picture changes. The counts from this lesson find the cheap wins first.',
    ),
    watch(
      'Follow the snippet. `a` is the counter before anything runs. `(0..100).collect()` knows it will get 100 items, so it allocates once: `b - a` is 1. The loop then starts a Vec with no room: the first push allocates room for 4, and the pushes that overflow it ask for 8, 16, 32, 64 and 128, five reallocations, so the second number is 6. The last number is the two lengths added, 100 and 100.',
      '1 6 200',
    ),
    gotcha(
      '`with_capacity(100)` reserves room for 100 items but the Vec is still empty: capacity is not length. The program prints `0 true`, then `v[0] = 1` panics with "index out of bounds". Reserving space makes later `push` calls cheap; it never creates items. To get 100 zeros use `vec![0; 100]` or `resize`.',
      capLenProg,
      { panic: 'index out of bounds', output: '0 true' },
    ),
    recap(
      'Do not teach or test with a stopwatch: count operations (closure calls), allocations (a counting global allocator) and bytes (size_of).',
      'A Vec grows geometrically; with_capacity(n) avoids the regrowth when n is known. Capacity is room, not length.',
      'clone() costs one allocation per owner of heap memory; Rc::clone, a borrow or a Cow costs none.',
      'For real timings: --release, a harness with variance, black_box, and a sampling profiler read by width; change one thing, measure again.',
    ),
  ],
};
