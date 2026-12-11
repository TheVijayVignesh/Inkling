// Deferred item D-4 · checks for rust-cow. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { cowSnippet, cowLocal } from '../steps/d4.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const prog = (...body) => L('#![allow(unused_imports)]', 'use std::borrow::Cow;', 'use std::rc::Rc;', 'fn main() {', ...body.map((l) => '    ' + l), '}');

const makeMutShared = prog('let mut a = Rc::new(vec![1, 2]);', 'let b = Rc::clone(&a);', 'Rc::make_mut(&mut a).push(3);', 'println!("{:?} {}", b, Rc::strong_count(&b));');
const tidyBad = L('use std::borrow::Cow;', 'fn tidy(s: &str) -> Cow<\'_, str> {', '    if s.contains(\'\\t\') {', '        Cow::Owned(s.replace(\'\\t\', " "))', '    } else {', '        s', '    }', '}', 'fn main() {', '    println!("{}", tidy("a\\tb"));', '}');

export default [
  {
    concept: 'rust-cow',
    lesson: {
      mentalModel:
        'Clone on write: pay for a copy only when you write and something is in the way. Rc::make_mut(&mut rc) changes shared data in place when the Rc is the only owner, and otherwise gives this Rc its own clone so the other owners keep the old value; Rc::get_mut gives &mut only to a sole owner (None otherwise), Rc::try_unwrap moves the value out of the last owner, and Rc::ptr_eq asks whether two Rcs share one allocation (== compares the values). Cow<str> is Borrowed(&str) or Owned(String): a function that only sometimes changes its input returns it, to_mut copies on first write and into_owned gives a String. A Borrowed Cow still has to borrow from something that outlives it (E0515 for a local).',
      snippet: cowSnippet,
      gotcha: 'Cow::Borrowed(&local) cannot be returned: the local is dropped at the end of the function (E0515); return Cow::Owned(local).',
    },
    questions: [
      po('a', 1, 'ptr_eq asks about identity, == about the values. What does this program show?', prog('let a = Rc::new(5);', 'let b = Rc::clone(&a);', 'let c = Rc::new(5);', 'println!("{} {} {}", Rc::ptr_eq(&a, &b), Rc::ptr_eq(&a, &c), *a == *c);'), ['Only a clone points at the same allocation.', 'Two separate Rc::new calls make two allocations with equal contents.']),
      mcq(
        'b',
        2,
        q('Two Rcs share a vector and one of them calls make_mut before pushing. What does this program show?', makeMutShared),
        ['[1, 2] 1: the pushing Rc was given its own copy', '[1, 2, 3] 2: both owners see the push', 'It panics because the value is shared', 'rustc rejects it because an Rc is read-only'],
        0,
        ['make_mut is allowed to change shared data.', 'Look at what happens to the owner that did not call it.'],
        { checks: [{ code: makeMutShared, output: '[1, 2] 1' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this function because a Cow borrows from a local String. Which error code does it report? (Answer like E0000.)', cowLocal),
        ['E0515'],
        'text',
        ['The message says it cannot return a value referencing a local variable.', 'It is the same error as returning &local.'],
        { checks: [rejects(cowLocal, 'E0515', 4)] },
      ),
      po('d', 2, 'A Cow is borrowed until it is written to. What does this program show?', prog('let mut c: Cow<str> = Cow::Borrowed("abc");', 'println!("{}", c.len());', 'c.to_mut().push(\'d\');', 'println!("{c} {}", matches!(c, Cow::Owned(_)));'), ['Reading a Cow works the same in both cases.', 'The first to_mut on a Borrowed value makes it Owned.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows a b?',
        tidyBad,
        [6],
        { line: 6, text: '        Cow::Borrowed(s)' },
        'a b',
        ['Both branches must have the type the function returns.', 'The else branch returns a plain &str.'],
      ),
      fb('f', 3, 'Fill the blank with the function that gives this Rc its own copy before changing it.', L('use std::rc::Rc;', '', 'fn main() {', '    let mut a = Rc::new(vec![1]);', '    let b = Rc::clone(&a);', '    Rc::___(&mut a).push(2);', '    println!("{:?} {:?}", a, b);', '}'), [['make_mut']], '[1, 2] [1]', ['It clones only when someone else shares the value.', 'The name says what it does to a shared value: it makes it mutable.']),
      multi(
        'g',
        3,
        'Each snippet is inside fn main with Rc and Cow imported. Which snippets print true?',
        ['let a = Rc::new(1); let b = Rc::clone(&a); println!("{}", Rc::ptr_eq(&a, &b));', 'let a = Rc::new(1); let b = Rc::new(1); println!("{}", Rc::ptr_eq(&a, &b));', 'let mut a = Rc::new(1); let _b = Rc::clone(&a); println!("{}", Rc::get_mut(&mut a).is_some());', 'let mut a = Rc::new(1); println!("{}", Rc::get_mut(&mut a).is_some());', 'let s = String::from("x"); let c: Cow<str> = Cow::Borrowed(&s); println!("{}", matches!(c, Cow::Owned(_)));'],
        [0, 3],
        ['get_mut needs a sole owner.', 'A Cow built with Cow::Borrowed is Borrowed until written to.'],
        {
          checks: [
            { code: prog('let a = Rc::new(1);', 'let b = Rc::clone(&a);', 'println!("{}", Rc::ptr_eq(&a, &b));'), output: 'true' },
            { code: prog('let a = Rc::new(1);', 'let b = Rc::new(1);', 'println!("{}", Rc::ptr_eq(&a, &b));'), output: 'false' },
            { code: prog('let mut a = Rc::new(1);', 'let _b = Rc::clone(&a);', 'println!("{}", Rc::get_mut(&mut a).is_some());'), output: 'false' },
            { code: prog('let mut a = Rc::new(1);', 'println!("{}", Rc::get_mut(&mut a).is_some());'), output: 'true' },
            { code: prog('let s = String::from("x");', 'let c: Cow<str> = Cow::Borrowed(&s);', 'println!("{}", matches!(c, Cow::Owned(_)));'), output: 'false' },
          ],
        },
      ),
    ],
  },
];
