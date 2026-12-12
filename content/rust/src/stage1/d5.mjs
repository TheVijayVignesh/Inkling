// Deferred item D-5 · checks for rust-collections-practice. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { collPracticeSnippet, collKeyNoHash } from '../steps/d5.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const prog = (...body) => L('#![allow(unused_imports)]', 'use std::cmp::Reverse;', 'use std::collections::{BinaryHeap, VecDeque};', 'fn main() {', ...body.map((l) => '    ' + l), '}');

const keyFixed = collKeyNoHash.replace('#[derive(Debug, PartialEq, Eq)]', '#[derive(Debug, PartialEq, Eq, Hash)]');
const jobNoOrd = L('use std::collections::BinaryHeap;', '#[derive(Debug, PartialEq, Eq)]', 'struct Job {', '    cost: u32,', '}', 'fn main() {', '    let mut h = BinaryHeap::new();', '    h.push(Job { cost: 3 });', '    println!("{}", h.len());', '}');
const dequeBad = L('use std::collections::VecDeque;', 'fn main() {', '    let mut q = VecDeque::from(vec!["a", "b", "c"]);', '    let mut out = String::new();', '    while let Some(x) = q.pop_back() {', '        out.push_str(x);', '    }', '    println!("{out}");', '}');

export default [
  {
    concept: 'rust-collections-practice',
    lesson: {
      mentalModel:
        'Pick the collection by the question you ask of it. BinaryHeap<T: Ord> answers "what is the largest next?" (pop and peek, O(log n); wrap items in Reverse for the smallest first; a tuple orders by its first field). VecDeque is a queue with O(1) push and pop at both ends, where Vec::remove(0) shifts everything. The entry API does "find or create, then change" in one lookup: and_modify(f).or_insert(v), or_default(), or_insert_with(f), on HashMap and BTreeMap alike. A custom map key needs derive(PartialEq, Eq, Hash) for HashMap and Ord for BTreeMap and BinaryHeap; a float field cannot derive them. A missing one is E0277.',
      snippet: collPracticeSnippet,
      gotcha: 'A key type without Hash cannot be inserted into a HashMap (E0277); derive Hash together with PartialEq and Eq.',
    },
    questions: [
      po('a', 1, 'A BinaryHeap gives back its largest item first. What does this program show?', prog('let mut h = BinaryHeap::new();', 'for n in [2, 8, 5] {', '    h.push(n);', '}', 'let top = h.pop();', 'println!("{:?} {:?}", top, h.peek());'), ['pop removes the largest.', 'peek shows what pop would give next, without removing it.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277) because the key type lacks something. Which derive list makes a struct usable as a HashMap key?', collKeyNoHash),
        ['Only Hash', 'Only PartialEq and Eq', 'PartialEq, Eq and Hash', 'Debug and Clone'],
        2,
        ['The map must compare keys and also hash them.', 'Equal keys must hash alike, so the three belong together.'],
        { checks: [rejects(collKeyNoHash, 'E0277', 6), { code: keyFixed, output: '1' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the item of the heap cannot be ordered. Which error code does it report? (Answer like E0000.)', jobNoOrd),
        ['E0277'],
        'text',
        ['The message says a trait bound is not satisfied.', 'The missing trait is the one a heap uses to find the largest.'],
        { checks: [rejects(jobNoOrd, 'E0277', 8)] },
      ),
      po('d', 2, 'The entry API updates a slot or creates it. What does this program show?', L('use std::collections::BTreeMap;', '', 'fn main() {', '    let mut m = BTreeMap::new();', '    for w in ["to", "be", "or", "not", "to", "be"] {', '        m.entry(w.len()).and_modify(|n| *n += 1).or_insert(10);', '    }', '    println!("{:?}", m);', '}'), ['The first time a length is seen, the slot is created with the or_insert value.', 'After that, and_modify runs instead.']),
      fix(
        'e',
        3,
        'This program should join the letters in the order they were queued, abc, but it shows cba. Which one line should change?',
        dequeBad,
        [5],
        { line: 5, text: '    while let Some(x) = q.pop_front() {' },
        'abc',
        ['A queue gives back the oldest item first.', 'The name of the method says which end it takes from.'],
      ),
      fb('f', 3, 'Fill the blank with the wrapper from std::cmp that makes a BinaryHeap give the smallest number first.', L('use std::collections::BinaryHeap;', '', 'fn main() {', '    let mut h = BinaryHeap::new();', '    for n in [4, 1, 3] {', '        h.push(std::cmp::___(n));', '    }', '    let least = h.pop().unwrap().0;', '    println!("{least}");', '}'), [['Reverse']], '1', ['It wraps the item and flips how two items compare.', 'Its name is the word for turning an order around.']),
      multi(
        'g',
        3,
        'Each snippet is inside fn main with BinaryHeap, Reverse and VecDeque imported. Which snippets print 1?',
        ['let mut h = BinaryHeap::from(vec![3, 1, 2]); println!("{}", h.pop().unwrap());', 'let mut h = BinaryHeap::new(); for n in [3, 1, 2] { h.push(Reverse(n)); } println!("{}", h.pop().unwrap().0);', 'let h = BinaryHeap::from(vec![3, 1, 2]); println!("{}", h.into_sorted_vec()[0]);', 'let mut q = VecDeque::from(vec![3, 1, 2]); println!("{}", q.pop_back().unwrap());', 'let mut q = VecDeque::from(vec![3, 1, 2]); q.rotate_left(1); println!("{}", q[0]);'],
        [1, 2, 4],
        ['into_sorted_vec is ascending.', 'rotate_left(1) moves the first item to the back.'],
        {
          checks: [
            { code: prog('let mut h = BinaryHeap::from(vec![3, 1, 2]);', 'println!("{}", h.pop().unwrap());'), output: '3' },
            { code: prog('let mut h = BinaryHeap::new();', 'for n in [3, 1, 2] { h.push(Reverse(n)); }', 'println!("{}", h.pop().unwrap().0);'), output: '1' },
            { code: prog('let h = BinaryHeap::from(vec![3, 1, 2]);', 'println!("{}", h.into_sorted_vec()[0]);'), output: '1' },
            { code: prog('let mut q = VecDeque::from(vec![3, 1, 2]);', 'println!("{}", q.pop_back().unwrap());'), output: '2' },
            { code: prog('let mut q = VecDeque::from(vec![3, 1, 2]);', 'q.rotate_left(1);', 'println!("{}", q[0]);'), output: '1' },
          ],
        },
      ),
    ],
  },
];
