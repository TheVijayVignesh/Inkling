// Deferred item D-5 · rust-collections-practice: BinaryHeap (with Reverse), VecDeque, the entry API in full, and a custom map key.
// Facts follow the std docs (BinaryHeap, VecDeque, Entry, Hash) and the error index (E0277). Every program is compiled and run by the build.
import { L, guess, explain, watch, gotcha, recap, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-collections-practice': [std('std/collections/struct.BinaryHeap.html', 'BinaryHeap'), std('std/collections/struct.VecDeque.html', 'VecDeque'), std('std/collections/hash_map/enum.Entry.html', 'Entry (and_modify, or_insert)'), errorCode('E0277', 'trait bound not satisfied')],
};

export const collPracticeSnippet = L(
  'use std::cmp::Reverse;',
  'use std::collections::{BinaryHeap, HashMap, VecDeque};',
  '#[derive(PartialEq, Eq, Hash)]',
  'struct Pos(i32, i32);',
  'fn main() {',
  '    let mut heap = BinaryHeap::new();',
  '    for n in [5, 2, 9] { heap.push(Reverse(n)); }',
  '    let mut q: VecDeque<i32> = VecDeque::new();',
  '    while let Some(Reverse(n)) = heap.pop() { q.push_front(n); }',
  '    let mut seen = HashMap::new();',
  '    for p in [Pos(0, 1), Pos(2, 2), Pos(0, 1)] {',
  '        seen.entry(p).and_modify(|n| *n += 1).or_insert(1);',
  '    }',
  '    println!("{:?} {} {:?}", q, seen.len(), seen.get(&Pos(0, 1)));',
  '}',
);
export const collKeyNoHash = L('use std::collections::HashMap;', '#[derive(Debug, PartialEq, Eq)]', 'struct Pos { x: i32, y: i32 }', 'fn main() {', '    let mut grid = HashMap::new();', '    grid.insert(Pos { x: 0, y: 1 }, "wall");', '    println!("{}", grid.len());', '}');

export default {
  'rust-collections-practice': [
    guess(
      'A guess first. A BinaryHeap is a priority queue. In what order does `pop` give back the numbers?',
      L('use std::collections::BinaryHeap;', '', 'fn main() {', '    let mut h = BinaryHeap::new();', '    for n in [3, 1, 4, 1, 5] {', '        h.push(n);', '    }', '    println!("{:?} {:?} {}", h.pop(), h.pop(), h.len());', '}'),
      ['Some(3) Some(1) 3: first in, first out', 'Some(5) Some(4) 3: the largest first', 'Some(1) Some(1) 3: the smallest first', 'Some(5) Some(1) 3: the first pushed and the last pushed'],
      1,
      'A `BinaryHeap` is a max-heap: `pop` always removes the largest element, whatever order the items were pushed in. Equal items are both kept. Pushing and popping cost about log n, which is why it is the tool for "give me the best item next" (a scheduler, a shortest-path search).',
      'Some(5) Some(4) 3',
    ),
    explain(
      'BinaryHeap: peek, Reverse and tuples',
      'A heap needs `T: Ord`. `peek()` looks at the largest without removing it, `into_sorted_vec()` returns everything in ascending order, and a tuple orders by its first field, then the second, so `(priority, name)` is the usual item. To get the smallest first, wrap items in `std::cmp::Reverse`, which flips the order: `Reverse(x)` is the tuple-struct you match on with `let Reverse(x) = ...`. A heap is not sorted inside; only the top is guaranteed.',
      L('use std::cmp::Reverse;', 'use std::collections::BinaryHeap;', '', 'fn main() {', '    let mut h = BinaryHeap::new();', '    for (cost, name) in [(5, "e"), (2, "b"), (9, "i")] {', '        h.push(Reverse((cost, name)));', '    }', '    let Reverse((c, n)) = h.pop().unwrap();', '    println!("{c} {n} {:?}", h.peek());', '    println!("{:?}", BinaryHeap::from(vec![3, 1, 2]).into_sorted_vec());', '}'),
      '2 b Some(Reverse((5, "e")))\n[1, 2, 3]',
    ),
    explain(
      'VecDeque: a queue with two ends',
      '`VecDeque<T>` is a ring buffer: `push_back` and `pop_front` make a first-in-first-out queue (breadth-first search, a work list), `push_front` and `pop_back` work at the other end, and all four cost O(1), where `Vec::remove(0)` shifts every element. It can be indexed (`q[1]`), iterated front to back and rotated. Prefer it to a Vec whenever you take items off the front.',
      L('use std::collections::VecDeque;', '', 'fn main() {', '    let mut q = VecDeque::new();', '    q.push_back(1);', '    q.push_back(2);', '    q.push_front(0);', '    let first = q.pop_front();', '    println!("{first:?} {:?} {}", q, q[1]);', '    q.rotate_left(1);', '    println!("{:?} {:?}", q, q.back());', '}'),
      'Some(0) [1, 2] 2\n[2, 1] Some(1)',
    ),
    explain(
      'The entry API in full',
      '`map.entry(key)` finds the slot for a key, empty or not, in one lookup. Then `or_insert(v)` fills an empty slot, `or_default()` fills it with the type\'s default (an empty Vec, 0), `or_insert_with(f)` computes the value only when needed, and `and_modify(|v| ...)` runs on an existing value; all return or chain into a `&mut V`. `.and_modify(|n| *n += 1).or_insert(1)` is "add one, starting at one"; `.or_default().push(x)` is "group into a list". The same calls exist on `BTreeMap`.',
      L('use std::collections::BTreeMap;', '', 'fn main() {', '    let mut count = BTreeMap::new();', '    let mut by_end: BTreeMap<char, Vec<&str>> = BTreeMap::new();', '    for w in ["ant", "bee", "ape", "bat", "ant"] {', '        let first = w.chars().next().unwrap();', '        count.entry(first).and_modify(|n| *n += 1).or_insert(1);', '        by_end.entry(w.chars().last().unwrap()).or_default().push(w);', '    }', '    println!("{:?}", count);', '    println!("{:?}", by_end);', '}'),
      '{\'a\': 3, \'b\': 2}\n{\'e\': ["bee", "ape"], \'t\': ["ant", "bat", "ant"]}',
    ),
    explain(
      'Your own type as a map key',
      'A key of `HashMap` or `HashSet` needs `Eq + Hash`; a key of `BTreeMap` or an item of `BinaryHeap` needs `Ord`. For a plain struct, derive them: `#[derive(PartialEq, Eq, Hash)]`. The rule behind it: two keys that are equal must hash the same, so derive both together (or write both by hand). A float field cannot derive `Eq`, `Hash` or `Ord` because of NaN, so use integers, or store the float as bits or in cents.',
      L('use std::collections::HashMap;', '', '#[derive(Debug, PartialEq, Eq, Hash)]', 'struct Pos {', '    x: i32,', '    y: i32,', '}', 'fn main() {', '    let mut grid = HashMap::new();', '    grid.insert(Pos { x: 0, y: 1 }, "wall");', '    grid.insert(Pos { x: 2, y: 2 }, "door");', '    println!("{:?} {:?}", grid.get(&Pos { x: 2, y: 2 }), grid.get(&Pos { x: 9, y: 9 }));', '}'),
      'Some("door") None',
    ),
    watch(
      'Follow the snippet. The heap holds Reverse(5), Reverse(2), Reverse(9) and pops the smallest number first: 2, then 5, then 9. Each one is pushed on the front of the deque, so the deque ends as [9, 5, 2]. The map counts positions with the entry API: Pos(0, 1) twice and Pos(2, 2) once, so it has 2 keys and Pos(0, 1) has count 2.',
      '[9, 5, 2] 2 Some(2)',
    ),
    gotcha(
      'A key type must say how it is hashed. `HashMap::insert` is only available when `K: Eq + Hash`; with a struct that derives only `PartialEq, Eq`, the call is E0277, "the trait bound `Pos: Hash` is not satisfied", and the help text suggests adding `#[derive(Hash)]`. The same error with `Ord` appears for a `BinaryHeap` or `BTreeMap` of a type that cannot be ordered.',
      collKeyNoHash,
      undefined,
      { code: 'E0277', line: 6 },
    ),
    recap(
      'BinaryHeap pops the largest first (Ord required); Reverse(x) turns it into a min-heap; peek and into_sorted_vec read without or after popping.',
      'VecDeque has O(1) push and pop at both ends: use it for queues and for anything taken off the front.',
      'entry(k).and_modify(f).or_insert(v), or_default() and or_insert_with(f) update or create a map slot with one lookup.',
      'A custom key needs derive(PartialEq, Eq, Hash) for hash maps and Ord for BTreeMap and BinaryHeap; the missing one is E0277.',
    ),
  ],
};
