// Deferred item D-6 · checks for rust-generics-more. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { genericsMoreSnippet, gmSameBad } from '../steps/d6.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const defs = ['use std::fmt::Display;', 'fn same<T: Display>(a: T, b: T) -> String { format!("{a}{b}") }', 'fn mixed(a: impl Display, b: impl Display) -> String { format!("{a}{b}") }', 'fn sum<const N: usize>(a: [i32; N]) -> i32 { a.iter().sum() }'];
const withDefs = (...body) => L('#![allow(dead_code)]', ...defs, 'fn main() {', ...body.map((l) => '    ' + l), '}');

const twoFns = L(...defs.slice(0, 3));
const mixedOk = L('#![allow(dead_code)]', ...defs.slice(0, 3), 'fn main() {', '    println!("{}", mixed(1, "x"));', '}');
const lenBad = L('fn sum<const N: usize>(a: [i32; N]) -> i32 { a.iter().sum() }', 'fn main() {', '    let a: [i32; 3] = [1, 2, 3, 4];', '    println!("{}", sum(a));', '}');
const bufBad = L('struct Buf<const N: usize> { data: [u8; N] }', 'fn cap(b: Buf<4>) -> usize { b.data.len() }', 'fn main() {', '    let b = Buf { data: [0u8; 8] };', '    println!("{}", cap(b));', '}');

export default [
  {
    concept: 'rust-generics-more',
    lesson: {
      mentalModel:
        'Three things beyond basic generics. A const parameter (const N: usize) makes a value part of the type: [T; N], Buf<4> and Buf<16> are different types, N is a constant in the code, and a mismatch is E0308. impl Trait in argument position is an unnamed type parameter, so two arguments may differ, while a named T ties them together (and can be given with the turbofish). Monomorphization writes one specialised copy per type used: no run-time cost, but bigger binaries and slower builds, so keep the generic shell thin (accept AsRef or Into, call one plain inner function); dyn Trait is the one-copy alternative with an indirect call.',
      snippet: genericsMoreSnippet,
      gotcha: 'One named type parameter means one type: same(1, "x") with (a: T, b: T) is E0308.',
    },
    questions: [
      po('a', 1, 'A const parameter is worked out from the argument. What does this program show?', L('fn len_of<const N: usize>(_a: [u8; N]) -> usize { N }', '', 'fn main() {', '    println!("{} {}", len_of([1, 2, 3]), len_of([0; 7]));', '}'), ['N is the length of the array given.', 'Each call has its own N.']),
      mcq(
        'b',
        2,
        q('Which of these two functions accept the call `(1, "x")`: an integer and a string?', twoFns),
        ['Only mixed', 'Only same', 'Both', 'Neither'],
        0,
        ['One of them uses a single type parameter for both arguments.', 'impl Display in each position is a separate type.'],
        { checks: [{ code: mixedOk, output: '1x' }, rejects(gmSameBad, 'E0308', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because an array of four elements does not fit a type of length 3. Which error code does it report? (Answer like E0000.)', lenBad),
        ['E0308'],
        'text',
        ['The message says the types do not match.', 'The length is part of the type, so this is an ordinary type mismatch.'],
        { checks: [rejects(lenBad, 'E0308', 3)] },
      ),
      po('d', 2, 'Each type gets its own copy of a generic function, which knows its type. What does this program show?', L('fn size<T>(_: &T) -> usize {', '    std::mem::size_of::<T>()', '}', '', 'fn main() {', '    println!("{} {} {}", size(&7u8), size(&7u64), size(&[0u8; 5]));', '}'), ['A u8 takes one byte and a u64 eight.', 'An array takes length times the size of one item.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308): `cap` only accepts a buffer of length 4. Which one line should change so that it shows 8?',
        bufBad,
        [2],
        { line: 2, text: 'fn cap<const N: usize>(b: Buf<N>) -> usize { b.data.len() }' },
        '8',
        ['The length of the buffer in main is 8.', 'Make the function generic over the length instead of fixing it.'],
      ),
      fb('f', 3, 'Fill the blank with the keyword that declares a parameter holding a number rather than a type.', L('fn total<___ N: usize>(a: [i32; N]) -> i32 {', '    a.iter().sum()', '}', '', 'fn main() {', '    println!("{}", total([4, 5, 6]));', '}'), [['const']], '15', ['It is the same keyword as for constants.', 'It comes before the name N, inside the angle brackets.']),
      multi(
        'g',
        3,
        'The functions same (one type parameter for both arguments), mixed (two impl Display arguments) and sum (const N) are defined. Which calls build?',
        ['mixed(1, 2.5)', 'same(1, 2.5)', 'same("a", "b")', 'sum([1, 2, 3])', 'sum(vec![1, 2, 3])'],
        [0, 2, 3],
        ['An integer and a float are different types.', 'A Vec is not an array.'],
        {
          checks: [
            { code: withDefs('println!("{}", mixed(1, 2.5));'), output: '12.5' },
            rejects(withDefs('println!("{}", same(1, 2.5));'), 'E0308', 7),
            { code: withDefs('println!("{}", same("a", "b"));'), output: 'ab' },
            { code: withDefs('println!("{}", sum([1, 2, 3]));'), output: '6' },
            rejects(withDefs('println!("{}", sum(vec![1, 2, 3]));'), 'E0308', 7),
          ],
        },
      ),
    ],
  },
];
