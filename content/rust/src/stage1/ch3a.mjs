// Rust Chapter 3 · Traits and generics (1/2): checks for rust-traits, rust-generics, rust-std-traits. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { traitsSnippet, genericsSnippet, stdSnippet } from '../steps/ch3a.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;
const hashKey = L('use std::collections::HashMap;', '', '#[derive(PartialEq, Eq)]', 'struct Id(u32);', '', 'fn main() {', '    let mut m = HashMap::new();', '    m.insert(Id(1), "a");', '    println!("{}", m.len());', '}');

// traits
const SP = ['trait Speak {', '    fn speak(&self) -> String;', '}', 'struct Dog;', 'impl Speak for Dog {', '    fn speak(&self) -> String { "Woof".to_string() }', '}'];
const speakProg = (...extra) => L(...SP, ...extra);
const noImpl = L('trait Greet {', '    fn hello(&self) -> String;', '}', 'struct Robot;', 'fn run(x: &impl Greet) {', '    println!("{}", x.hello());', '}', 'fn main() {', '    run(&Robot);', '}');
const missing2 = L('trait Area {', '    fn area(&self) -> u32;', '    fn double(&self) -> u32 { self.area() * 2 }', '}', 'struct Sq(u32);', 'impl Area for Sq {}', 'fn main() {', '    println!("{}", Sq(3).double());', '}');
const missingFix = L('trait Area {', '    fn area(&self) -> u32;', '    fn double(&self) -> u32 { self.area() * 2 }', '}', 'struct Sq(u32);', 'impl Area for Sq {}', 'fn main() {', '    println!("{}", Sq(3).double());', '}');
// generics
const noBoundSum = L('fn add_all<T>(a: T, b: T) -> T {', '    a + b', '}', '', 'fn main() {', '    println!("{}", add_all(2, 3));', '}');
const geNoBound = L('fn pick_max<T>(x: T, y: T) -> T {', '    if x > y { x } else { y }', '}', '', 'fn main() {', '    println!("{}", pick_max(4, 8));', '}');
const vecInfer = L('fn main() {', '    let items = Vec::new();', '    println!("{}", items.is_empty());', '}');
const geProg = (call) => L('fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {', '    let mut best = items[0];', '    for &x in items {', '        if x > best { best = x; }', '    }', '    best', '}', 'fn main() {', `    println!("{:?}", ${call});`, '}');
// std traits
const sortF = L('fn main() {', '    let mut prices = vec![9.5, 3.25, 7.0];', '    prices.sort();', '    println!("{:?}", prices);', '}');
const stNoOrd = L('struct Ticket { seat: u8 }', '', 'fn main() {', '    let mut row = vec![Ticket { seat: 9 }, Ticket { seat: 4 }];', '    row.sort();', '    println!("{}", row[0].seat);', '}');
const sortProg = (items) => main(`let mut v = vec![${items}];`, 'v.sort();', 'println!("{:?}", v);');

export default [
  // ------------------------------------------------------------ rust-traits
  {
    concept: 'rust-traits',
    lesson: {
      mentalModel:
        'A trait declares methods that a type can promise to have; `impl Trait for Type` provides them, and a default method body may be kept or overridden. `&impl Trait` (or a bound) accepts any implementing type, and a type without the impl is rejected with E0277; an impl that leaves out a method without a default is E0046. The orphan rule allows an impl only when the trait or the type belongs to your crate (E0117). #[derive] writes impls of common traits for you.',
      snippet: traitsSnippet,
      gotcha: 'An impl must provide every method that has no default body (E0046).',
    },
    questions: [
      po('a', 1, 'A default method uses the required one. What does this program show?', L('trait Shape {', '    fn sides(&self) -> u32;', '    fn describe(&self) -> String { format!("{} sides", self.sides()) }', '}', 'struct Tri;', 'struct Square;', 'impl Shape for Tri { fn sides(&self) -> u32 { 3 } }', 'impl Shape for Square {', '    fn sides(&self) -> u32 { 4 }', '    fn describe(&self) -> String { "a square".to_string() }', '}', 'fn main() {', '    println!("{} / {}", Tri.describe(), Square.describe());', '}'), ['Tri keeps the default describe.', 'Square overrides it.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report that the trait is not implemented?', noImpl),
        ['Line 4, the struct', 'Line 5, the function run', 'Line 9, the call', 'Line 1, the trait'],
        2,
        ['Where is a Robot first used as a Greet?', 'The error is at the call, not at the definition.'],
        { checks: [rejects(noImpl, 'E0277', 9)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this impl because it leaves out a method that has no default body. Which error code does it report? (Answer like E0000.)', missing2),
        ['E0046'],
        'text',
        ['The message lists the missing trait item.', 'The default method double is not the one that is missing.'],
        { checks: [rejects(missing2, 'E0046', 6)] },
      ),
      po('d', 2, 'One generic call, two types. What does this program show?', speakProg('struct Cat;', 'impl Speak for Cat {', '    fn speak(&self) -> String { "Meow".to_string() }', '}', 'fn twice(x: &impl Speak) -> String { format!("{0} {0}", x.speak()) }', 'fn main() {', '    println!("{} / {}", twice(&Dog), twice(&Cat));', '}'), ['Each type supplies its own speak.', 'twice repeats the result.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0046). Which one line should change so that it shows 6?',
        missingFix,
        [6],
        { line: 6, text: 'impl Area for Sq { fn area(&self) -> u32 { self.0 } }' },
        '6',
        ['The impl must provide the required method.', 'double doubles the area: what area gives 6?'],
      ),
      fb('f', 3, 'Fill the blank so that Cat implements Speak.', speakProg('struct Cat;', 'impl Speak ___ Cat {', '    fn speak(&self) -> String { "Meow".to_string() }', '}', 'fn main() {', '    println!("{} {}", Dog.speak(), Cat.speak());', '}'), [['for']], 'Woof Meow', ['The keyword that connects a trait to a type.', 'It is also used in loops.']),
      multi(
        'g',
        3,
        'Which of these impls does the orphan rule allow in your crate? (Speak is your trait; Dog is your type.)',
        ['impl Speak for Vec<i32>', 'impl std::ops::Add for Vec<i32>', 'impl std::fmt::Display for Dog', 'impl Speak for i32', 'impl Iterator for String'],
        [0, 2, 3],
        ['Either the trait or the type must be defined in your crate.', 'Add and Iterator are both std traits; Vec and String are std types.'],
        {
          checks: [
            { code: speakProg('impl Speak for Vec<i32> {', '    fn speak(&self) -> String { "list".to_string() }', '}', 'fn main() {', '    let _d = Dog;', '    println!("{}", vec![1].speak());', '}'), output: 'list' },
            rejects(L('impl std::ops::Add for Vec<i32> {', '    type Output = Vec<i32>;', '    fn add(self, _o: Vec<i32>) -> Vec<i32> { self }', '}', 'fn main() {}'), 'E0117', 1),
            { code: L('struct Dog;', 'impl std::fmt::Display for Dog {', '    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { write!(f, "dog") }', '}', 'fn main() {', '    println!("{}", Dog);', '}'), output: 'dog' },
            { code: L('trait Speak {', '    fn speak(&self) -> String;', '}', 'impl Speak for i32 {', '    fn speak(&self) -> String { format!("int {self}") }', '}', 'fn main() {', '    println!("{}", 5.speak());', '}'), output: 'int 5' },
            rejects(L('impl Iterator for String {', '    type Item = u8;', '    fn next(&mut self) -> Option<u8> { None }', '}', 'fn main() {}'), 'E0117', 1),
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-generics
  {
    concept: 'rust-generics',
    lesson: {
      mentalModel:
        'A type parameter <T: Bound> makes a function or struct work for many types, and the bounds say what T can do: without PartialOrd, `a > b` on a T is E0369. Several bounds join with +, and a where clause carries long ones; impl<T: Bound> Struct<T> gives methods only to types that qualify. The compiler makes one copy of the code per type used (monomorphization), so generics are free at run time. Name the type with the turbofish ::<T> or an annotation when it cannot be inferred (E0282).',
      snippet: genericsSnippet,
      gotcha: 'Vec::new() alone does not say what the vector holds: E0282; annotate the type or use the vector so it is fixed.',
    },
    questions: [
      po('a', 1, 'A generic struct holds one type at a time. What does this program show?', L('struct Pair<T> { first: T, second: T }', 'fn main() {', '    let a = Pair { first: 1, second: 2 };', '    let b = Pair { first: "x", second: "y" };', '    println!("{} {} {} {}", a.second, a.first, b.second, b.first);', '}'), ['T is i32 for a and &str for b.', 'Read the fields in the order written in the println!.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0369). On which line does it report the problem?', noBoundSum),
        ['Line 1, the signature', 'Line 2, the addition', 'Line 6, the call', 'Line 5, main'],
        1,
        ['The compiler knows nothing about T except its bounds.', 'The error is where + is used.'],
        { checks: [rejects(noBoundSum, 'E0369', 2)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the type of the vector cannot be worked out. Which error code does it report? (Answer like E0000.)', vecInfer),
        ['E0282'],
        'text',
        ['The message asks for a type annotation.', 'Nothing says what the vector holds.'],
        { checks: [rejects(vecInfer, 'E0282', 2)] },
      ),
      po('d', 2, 'The bounds decide which calls work. What does this program show?', L('fn bigger<T: PartialOrd>(a: T, b: T) -> T {', '    if a > b { a } else { b }', '}', '', 'fn main() {', '    println!("{} {} {}", bigger(3, 8), bigger("pear", "apple"), bigger(2.5, 1.5));', '}'), ['Strings compare in dictionary order.', 'Each call picks the larger of its two values.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0369). Which one line should change so that it shows 8?',
        geNoBound,
        [1],
        { line: 1, text: 'fn pick_max<T: PartialOrd>(x: T, y: T) -> T {' },
        '8',
        ['The function needs to know that T can be compared.', 'Add a bound in the angle brackets.'],
      ),
      fb('f', 3, 'Fill the blank so that the number is parsed as a u8.', main('let n = "42".parse::<___>().unwrap();', 'println!("{}", n + 1);'), [['u8']], '43', ['The turbofish names the type to produce.', 'An unsigned 8-bit type.']),
      multi(
        'g',
        3,
        'With `fn largest<T: PartialOrd + Copy>(items: &[T]) -> T`, which calls compile?',
        ['largest(&[1, 2])', 'largest(&[1.5, 2.5])', 'largest(&[String::from("a")])', 'largest(&[vec![1]])', 'largest(&[(1, 2), (3, 0)])'],
        [0, 1, 4],
        ['T must be both comparable and Copy.', 'Strings and vectors own memory.'],
        {
          checks: [
            { code: geProg('largest(&[1, 2])'), output: '2' },
            { code: geProg('largest(&[1.5, 2.5])'), output: '2.5' },
            rejects(geProg('largest(&[String::from("a")])'), 'E0277', 9),
            rejects(geProg('largest(&[vec![1]])'), 'E0277', 9),
            { code: geProg('largest(&[(1, 2), (3, 0)])'), output: '(3, 0)' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-std-traits
  {
    concept: 'rust-std-traits',
    lesson: {
      mentalModel:
        'Derive Debug, Clone, Copy, PartialEq and Default; write Display by hand. PartialEq/Eq give ==, PartialOrd/Ord give < and sort, Hash makes a map key; floats are PartialEq and PartialOrd only (NaN), so sorting or hashing them directly is E0277 (use sort_by with partial_cmp). From/Into, TryFrom and AsRef convert, and operators are traits (Add for +). When a trait bound is not met, rustc says E0277 and names the type and the trait.',
      snippet: stdSnippet,
      gotcha: 'sort() needs Ord: a struct with no derive, or a Vec<f64>, is E0277.',
    },
    questions: [
      po('a', 1, 'Derived traits compare fields from the top. What does this program show?', L('#[derive(Debug, PartialEq, PartialOrd, Default)]', 'struct Score { points: u32, bonus: u32 }', '', 'fn main() {', '    let a = Score { points: 5, bonus: 1 };', '    let b = Score { points: 5, bonus: 2 };', '    println!("{} {} {:?}", a == b, a < b, Score::default());', '}'), ['The first field is equal, so the second decides the order.', 'Default gives zeros.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report the missing trait?', sortF),
        ['Line 2, the vector', 'Line 3, the sort', 'Line 4, the println!', 'Line 1, main'],
        1,
        ['Which method needs a total order?', 'The vector is fine; the call is not.'],
        { checks: [rejects(sortF, 'E0277', 3)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because Ticket has no ordering. Which error code does it report? (Answer like E0000.)', stNoOrd),
        ['E0277'],
        'text',
        ['The message says the trait bound Ticket: Ord is not satisfied.', 'It is the same code as for f64.'],
        { checks: [rejects(stNoOrd, 'E0277', 5)] },
      ),
      po('d', 2, 'From and Into convert, TryFrom may fail. What does this program show?', L('struct Meters(u32);', 'impl From<u32> for Meters {', '    fn from(n: u32) -> Meters { Meters(n * 1000) }', '}', 'fn main() {', '    let a = Meters::from(2);', '    let b: Meters = 3.into();', '    let small = u8::try_from(300_i32);', '    println!("{} {} {}", a.0, b.0, small.is_err());', '}'), ['into is the same conversion read the other way.', '300 does not fit in a u8.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0277). Which one line should change so that it shows [3.25, 7.0, 9.5]?',
        sortF,
        [3],
        { line: 3, text: '    prices.sort_by(|a, b| a.partial_cmp(b).unwrap());' },
        '[3.25, 7.0, 9.5]',
        ['Floats are only partially ordered.', 'sort_by takes your own comparison.']),
      fb('f', 3, 'Fill the blank so that two Points can be compared with ==.', L('#[derive(Debug, ___)]', 'struct Point { x: i32, y: i32 }', '', 'fn main() {', '    let a = Point { x: 1, y: 2 };', '    let b = Point { x: 1, y: 2 };', '    println!("{}", a == b);', '}'), [['PartialEq']], 'true', ['== comes from a trait.', 'The "partial" version is enough.']),
      multi(
        'g',
        3,
        'Which of these vectors can be sorted with `v.sort()`?',
        ['vec![3, 1, 2]', 'vec![String::from("b"), String::from("a")]', 'vec![2.5, 1.5]', 'vec![(2, "b"), (1, "a")]', 'vec![Some(2.5), None]'],
        [0, 1, 3],
        ['sort needs the item type to be Ord.', 'Floats, and anything made of floats, are not.'],
        {
          checks: [
            { code: sortProg('3, 1, 2'), output: '[1, 2, 3]' },
            { code: sortProg('String::from("b"), String::from("a")'), output: '["a", "b"]' },
            rejects(sortProg('2.5, 1.5'), 'E0277', 3),
            { code: sortProg('(2, "b"), (1, "a")'), output: '[(1, "a"), (2, "b")]' },
            rejects(sortProg('Some(2.5), None'), 'E0277', 3),
          ],
        },
      ),
      fb(
        'h',
        4,
        'Fill the blank in the derive list so that Id can be a key of the HashMap.',
        hashKey.replace('#[derive(PartialEq, Eq)]', '#[derive(PartialEq, Eq, ___)]'),
        [['Hash']],
        '1',
        ['A key must be hashed and compared; two of the three are already derived.', 'Without it, the error says the trait bound `Id: ...` is not satisfied.'],
      ),
    ],
  },
];
