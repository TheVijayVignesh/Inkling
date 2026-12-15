// Deferred item D-2 · checks for rust-unsafe-deep. See ch0a.mjs for the key rules. Undefined behaviour is never shown by an output: every
// program is sound or is rejected by rustc, and one claim is docs-verified (UNVERIFIED.json).
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { cLenSnippet } from '../steps/d2.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const prog = (...body) => L('#![allow(unused_imports)]', 'use std::mem::{MaybeUninit, transmute};', 'use std::thread;', 'fn main() {', ...body.map((l) => '    ' + l), '}');

const ptrCheck = prog(
  'let a = [1, 2, 3, 4];',
  'let p = a.as_ptr();',
  '// SAFETY: the end pointer is formed, never read.',
  'let q = unsafe { p.add(4) };',
  '// SAFETY: both pointers belong to a, and q minus 3 is item 1.',
  'println!("{} {}", unsafe { q.offset_from(p) }, unsafe { *q.sub(3) });',
);
const widen = prog('let n: u64 = unsafe { transmute(1u32) };', 'println!("{n}");');
const handleBad = L('use std::thread;', 'struct Handle(*mut u8);', 'fn main() {', '    let mut x = 0u8;', '    let h = Handle(&mut x);', '    thread::scope(|s| {', '        s.spawn(move || { let _h = h; });', '    });', '    println!("{x}");', '}');
const handleField = L('use std::thread;', 'struct Handle(*mut u8);', '// SAFETY: the pointer is used by one thread only.', 'unsafe impl Send for Handle {}', 'fn main() {', '    let mut x = 0u8;', '    let h = Handle(&mut x);', '    thread::scope(|s| {', '        s.spawn(move || unsafe { *h.0 = 5 });', '    });', '    println!("{x}");', '}');
const levelProg = L(
  'use std::mem::transmute;',
  '#[repr(u8)]',
  '#[allow(dead_code)]',
  'enum Level { Low = 1, High = 2 }',
  'fn from_byte(b: u8) -> Option<Level> {',
  '    if (1..=2).contains(&b) { Some(unsafe { transmute::<u8, Level>(b) }) } else { None }',
  '}',
  'fn main() {',
  '    let (a, b) = (from_byte(1), from_byte(0));',
  '    println!("{} {} {}", matches!(a, Some(Level::Low)), matches!(a, Some(Level::High)), b.is_none());',
  '}',
);
const peekProg = L('pub unsafe fn peek(p: *const u8) -> u8 {', '    unsafe { *p }', '}', 'fn main() {', '    let b = 7u8;', '    // SAFETY: &b is a valid, aligned pointer to a live u8.', '    println!("{}", unsafe { peek(&b) });', '}');

export default [
  {
    concept: 'rust-unsafe-deep',
    lesson: {
      mentalModel:
        'The unsafe tools a senior reader meets, each a promise the compiler cannot check. MaybeUninit<T> is a slot that may hold garbage: write every part, then assume_init (early is UB). transmute::<A, B> checks only that the sizes match (E0512) and the bits are yours to justify; prefer to_bits, from_le_bytes or a checked conversion, and check a byte is a discriminant before turning it into a repr(u8) enum. FFI: edition 2024 needs unsafe extern "C" { }, each item safe fn or unsafe fn, C types (c_char, usize, raw pointers), a CString kept alive while C uses it, and a # Safety section on a pub unsafe fn. A pointer is an address plus provenance: add stays inside the allocation or one past its end, and with_addr keeps the original provenance. unsafe impl Send is a promise written with its argument; a closure that names p.0 captures the field, not the wrapper.',
      snippet: cLenSnippet,
      gotcha: 'unsafe impl Send is not enough if the closure names a field: move || *p.0 = 5 captures the raw pointer, not the wrapper (E0277); use the whole wrapper.',
    },
    questions: [
      po('a', 2, 'Pointer arithmetic may reach one item past the end. What does this program show?', ptrCheck, ['q is the pointer one past the last of four items.', 'offset_from counts items, and sub(3) goes back three items from q.']),
      mcq(
        'b',
        2,
        q('What does rustc do with this program?', widen),
        ['It shows 1', 'It shows 4294967296', 'It rejects it: the two types have different sizes (E0512)', 'It builds and the extra four bytes hold garbage'],
        2,
        ['transmute is checked at compile time for one thing.', 'A u32 and a u64 are not the same number of bytes.'],
        { checks: [rejects(widen, 'E0512', 5)] },
      ),
      sa(
        'c',
        3,
        q('This wrapper holds a raw pointer and was never marked Send. rustc rejects moving it into a spawned closure. Which error code does it report? (Answer like E0000.)', handleBad),
        ['E0277'],
        'text',
        ['The complaint is about a trait the type does not implement.', 'It is the same family of error as the missing Send on Rc.'],
        { checks: [rejects(handleBad, 'E0277', 7)] },
      ),
      fb('d', 3, 'Fill the blank with the method that promises the value is now fully written.', L('use std::mem::MaybeUninit;', '', 'fn main() {', '    let mut x = MaybeUninit::<u32>::uninit();', '    x.write(5);', '    // SAFETY: x was just written.', '    println!("{}", unsafe { x.___() });', '}'), [['assume_init', 'assume_init_read', 'assume_init_ref', 'assume_init_mut']], '5', ['It is unsafe because the compiler cannot see the writes.', 'The method name states what you assume about the value.']),
      fix(
        'e',
        4,
        'Handle implements Send, yet rustc rejects this program (E0277). Which one line should change so that it shows 5?',
        handleField,
        [9],
        { line: 9, text: '        s.spawn(move || { let h = h; unsafe { *h.0 = 5 } });' },
        '5',
        ['The closure does not capture what you think it captures.', 'Name the whole wrapper inside the closure before using its field.'],
      ),
      po('f', 4, 'A byte is checked before it becomes an enum value. What does this program show?', levelProg, ['The enum has discriminants 1 and 2 only.', 'from_byte(0) fails the range check.']),
      multi(
        'g',
        4,
        'Which of these statements about unsafe Rust in edition 2024 are true? (The Rust Reference, "External blocks", and the Rustonomicon.)',
        ['An extern block must be written unsafe extern', 'A safe fn declared in an unsafe extern block can be called without an unsafe block', 'transmute between types of different sizes compiles and zero-fills the rest', 'ptr.add may move any distance past an allocation as long as the pointer is never read', 'unsafe impl Send is a promise the compiler cannot check', 'MaybeUninit::assume_init is a safe function because MaybeUninit is a safe type'],
        [0, 1, 4],
        ['Three of these are promises or rules in the Reference; the other three describe checks that do not exist.', 'add is allowed to reach one item past the end, not further.'],
        { engine: 'docs', docs: 'https://doc.rust-lang.org/reference/items/external-blocks.html', claim: 'In edition 2024 an extern block must be written unsafe extern; an item declared safe in it can be called without unsafe, an unsafe item (the default) cannot. mem::transmute requires source and destination to be the same size (E0512 otherwise), pointer add must stay inside one allocation or one past its end, unsafe impl of Send is an unchecked promise by the implementer, and MaybeUninit::assume_init is an unsafe function.' },
      ),
      mcq(
        'h',
        4,
        q('Clippy warns about this function (clippy::missing_safety_doc). What does it ask for?', peekProg),
        ['A "// SAFETY:" comment inside the body', 'A "# Safety" section in the doc comment that states the caller\'s obligations', 'The attribute #[inline(never)] on the function', 'An assert! on the pointer at the top of the body'],
        1,
        ['The lint is about the people who call the function, not the one who wrote it.', 'The call site in main already has its own comment.'],
        { checks: [{ code: peekProg, lints: 'clippy', warnings: ['clippy::missing_safety_doc'], output: '7' }] },
      ),
    ],
  },
];

