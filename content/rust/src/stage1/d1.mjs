// Deferred item D-1 · checks for rust-variance-hrtb. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { varianceSnippet, varKeepLocal } from '../steps/d1.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');

const vecPush = L('fn main() {', '    let mut v: Vec<&\'static str> = vec!["a"];', '    let local = String::from("b");', '    v.push(&local);', '    println!("{}", v.len());', '}');
const twiceBad = L('fn twice<\'a, F: Fn(&\'a str) -> &\'a str>(f: F) -> usize {', '    let x = String::from(" a ");', '    let y = String::from(" bb ");', '    f(&x).len() + f(&y).len()', '}', 'fn main() {', '    println!("{}", twice(|s| s.trim()));', '}');
const gStatic = main('let s = String::from("a");', 'let t: &\'static str = &s;', 'println!("{t}");');
const gVec = main('let mut v: Vec<&\'static str> = vec!["a"];', 'let local = String::from("b");', 'v.push(&local);', 'println!("{}", v.len());');

export default [
  {
    concept: 'rust-variance-hrtb',
    lesson: {
      mentalModel:
        'Lifetimes have an order, and that decides which conversions are free. &\'long T can be used as &\'short T (covariance), so a literal fits where a shorter borrow is wanted; the reverse never works. &mut T is invariant in T, and so are Cell and RefCell: behind a mutable path a lifetime must match exactly, or a short borrow could be written into a long-lived slot. T: \'a means every reference inside T lives at least \'a, and T: \'static means T holds no borrow that can end (owned data qualifies; it does not mean "lives forever"). for<\'a> means "for every lifetime": F: Fn(&str) -> &str already is one, and it lets the body call F on several locals. Mismatches are E0597.',
      snippet: varianceSnippet,
      gotcha: 'A reference annotated &\'static str behind &mut cannot shrink, so a borrow of a local is E0597.',
    },
    questions: [
      po('a', 1, 'A longer-lived reference can stand in for a shorter one. What does this program show?', L('fn first<\'a>(a: &\'a str, _b: &\'a str) -> &\'a str { a }', '', 'fn main() {', '    let owned = String::from("owned");', '    println!("{} {}", first("static", &owned), first(&owned, "x"));', '}'), ['The literal and the borrow of owned fit the same lifetime.', 'The function returns its first argument.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0597). What is the reason?', varKeepLocal),
        ['The argument borrows a local, and T: \'static only accepts values with no short-lived borrow', 'Box<dyn Debug> cannot hold a String', 'T: \'static means the value must live for the whole program, and the String is dropped sooner', 'Debug is not implemented for &String'],
        0,
        ['Think about what the argument is: the value or a reference to something local.', 'An owned String would be accepted.'],
        { checks: [rejects(varKeepLocal, 'E0597', 6)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the Vec was declared to hold \'static strings. Which error code does it report? (Answer like E0000.)', vecPush),
        ['E0597'],
        'text',
        ['The message says a value does not live long enough.', 'The local String is dropped while the Vec could still hold a borrow of it.'],
        { checks: [rejects(vecPush, 'E0597', 4)] },
      ),
      po('d', 2, 'The closure is called on two different local Strings. What does this program show?', L('fn apply<F>(f: F) -> String', 'where F: for<\'a> Fn(&\'a str) -> &\'a str {', '    let a = String::from("x-y");', '    let b = String::from("p-q-r");', '    format!("{}{}", f(&a), f(&b))', '}', 'fn main() {', '    println!("{}", apply(|s| s.split(\'-\').next().unwrap()));', '}'), ['split gives the pieces; next takes the first.', 'The same closure works on both borrows.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0597) because one fixed lifetime must cover both calls. Which one line should change so that it shows 3?',
        twiceBad,
        [1],
        { line: 1, text: 'fn twice<F: for<\'a> Fn(&\'a str) -> &\'a str>(f: F) -> usize {' },
        '3',
        ['The closure is called on x and then on y, which live for different times.', 'Make the bound hold for any lifetime instead of one chosen by the caller.'],
      ),
      fb('f', 3, 'Fill the blank with the keyword that makes the bound hold for every lifetime of the borrow.', L('fn total<T>(c: T) -> u32', 'where', '    ___<\'a> &\'a T: IntoIterator<Item = &\'a u32>,', '{', '    let mut sum = 0;', '    for x in &c {', '        sum += *x;', '    }', '    sum', '}', 'fn main() {', '    println!("{}", total(vec![4, 5]));', '}'), [['for']], '9', ['The same word starts a loop.', 'It introduces a higher-ranked trait bound (HRTB), placed in front of the lifetime list.']),
      multi(
        'g',
        3,
        'Each snippet is the body of fn main. Which of them build?',
        ['let s: &\'static str = "a"; let t: &str = s; println!("{t}");', 'let s = String::from("a"); let t: &\'static str = &s; println!("{t}");', 'let mut v: Vec<&\'static str> = vec!["a"]; let local = String::from("b"); v.push(&local); println!("{}", v.len());', 'let local = String::from("b"); let mut v = vec!["a"]; v.push(&local); println!("{}", v.len());', 'fn keep<T: \'static>(_t: T) {} keep(String::from("x")); println!("ok");'],
        [0, 3, 4],
        ['A type annotation of \'static is a promise about every borrow stored in it.', 'Without the annotation the compiler picks a lifetime short enough for everything.'],
        {
          checks: [
            { code: main('let s: &\'static str = "a";', 'let t: &str = s;', 'println!("{t}");'), output: 'a' },
            rejects(gStatic, 'E0597', 3),
            rejects(gVec, 'E0597', 4),
            { code: main('let local = String::from("b");', 'let mut v = vec!["a"];', 'v.push(&local);', 'println!("{}", v.len());'), output: '2' },
            { code: main('fn keep<T: \'static>(_t: T) {}', 'keep(String::from("x"));', 'println!("ok");'), output: 'ok' },
          ],
        },
      ),
    ],
  },
];
