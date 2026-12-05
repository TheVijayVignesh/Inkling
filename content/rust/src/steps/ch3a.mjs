// Rust Chapter 3 · Traits and generics (1/2): rust-traits, rust-generics, rust-std-traits. Facts follow the Rust Book ch. 10.1-10.2, 20.2,
// the std docs for the standard traits and the error index (E0277, E0117, E0046, E0369, E0282, E0599).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-traits': [book('ch10-02-traits.html', 'Traits: defining shared behavior'), reference('items/implementations.html', 'Implementations (the orphan rule)'), errorCode('E0046', 'missing trait item'), errorCode('E0117', 'orphan rule')],
  'rust-generics': [book('ch10-01-syntax.html', 'Generic data types'), book('ch10-02-traits.html', 'Traits as parameters and trait bounds'), errorCode('E0369', 'binary operation on a generic type'), errorCode('E0282', 'type annotations needed')],
  'rust-std-traits': [std('std/index.html#traits', 'std: the standard traits'), std('std/cmp/trait.Ord.html', 'Ord'), std('std/convert/trait.From.html', 'From'), errorCode('E0277', 'trait bound not satisfied')],
};

// ---------------------------------------------------------------- rust-traits
export const traitsSnippet = L(
  'trait Speak {',
  '    fn name(&self) -> String;',
  '    fn speak(&self) -> String {',
  '        format!("{} makes a sound", self.name())',
  '    }',
  '}',
  'struct Dog;',
  'struct Cat;',
  'impl Speak for Dog {',
  '    fn name(&self) -> String { "Dog".to_string() }',
  '    fn speak(&self) -> String { "Woof".to_string() }',
  '}',
  'impl Speak for Cat {',
  '    fn name(&self) -> String { "Cat".to_string() }',
  '}',
  'fn intro(x: &impl Speak) -> String { x.speak() }',
  'fn main() { println!("{} / {}", intro(&Dog), intro(&Cat)); }',
);
const trMissing = L('trait Speak {', '    fn speak(&self) -> String;', '}', 'struct Dog;', 'impl Speak for Dog {}', 'fn main() {', '    println!("{}", Dog.speak());', '}');
const trOrphan = L('use std::fmt;', '', 'impl fmt::Display for Vec<i32> {', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "list") }', '}', '', 'fn main() {', '    println!("{}", vec![1]);', '}');

// ---------------------------------------------------------------- rust-generics
export const genericsSnippet = L(
  'fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {',
  '    let mut best = items[0];',
  '    for &x in items {',
  '        if x > best { best = x; }',
  '    }',
  '    best',
  '}',
  'struct Pair<T> { a: T, b: T }',
  'impl<T: PartialOrd + std::fmt::Display> Pair<T> {',
  '    fn show_max(&self) {',
  '        if self.a > self.b { println!("{}", self.a); } else { println!("{}", self.b); }',
  '    }',
  '}',
  'fn main() {',
  '    println!("{} {:.1}", largest(&[3, 9, 4]), largest(&[1.5, 0.5]));',
  '    Pair { a: "x", b: "y" }.show_max();',
  '}',
);
const geNoBound = L('fn bigger<T>(a: T, b: T) -> T {', '    if a > b { a } else { b }', '}', '', 'fn main() {', '    println!("{}", bigger(3, 8));', '}');
const geInfer = L('fn main() {', '    let v = Vec::new();', '    println!("{}", v.len());', '}');

// ---------------------------------------------------------------- rust-std-traits
export const stdSnippet = L(
  'use std::ops::Add;',
  '',
  '#[derive(Debug, Clone, Copy, PartialEq, Default)]',
  'struct V2 { x: i32, y: i32 }',
  '',
  'impl Add for V2 {',
  '    type Output = V2;',
  '    fn add(self, o: V2) -> V2 { V2 { x: self.x + o.x, y: self.y + o.y } }',
  '}',
  'impl From<(i32, i32)> for V2 {',
  '    fn from(t: (i32, i32)) -> V2 { V2 { x: t.0, y: t.1 } }',
  '}',
  'fn main() {',
  '    let a = V2::from((1, 2)) + V2::default() + (3, 4).into();',
  '    println!("{:?} {}", a, a == V2 { x: 4, y: 6 });',
  '}',
);
const stFloats = L('fn main() {', '    let mut v = vec![2.5, 1.0];', '    v.sort();', '    println!("{:?}", v);', '}');
const stNoOrd = L('struct Card { rank: u8 }', '', 'fn main() {', '    let mut hand = vec![Card { rank: 3 }, Card { rank: 1 }];', '    hand.sort();', '    println!("{}", hand[0].rank);', '}');

export default {
  // ------------------------------------------------------------ rust-traits
  'rust-traits': [
    guess(
      'A guess first. A function asks for anything that can speak. What happens when this is built?',
      L('trait Speak {', '    fn speak(&self) -> String;', '}', 'struct Rock;', 'fn talk(x: &impl Speak) {', '    println!("{}", x.speak());', '}', 'fn main() {', '    talk(&Rock);', '}'),
      ['It shows nothing', 'rustc rejects line 9: Rock does not implement Speak (E0277)', 'It panics', 'It shows Rock'],
      1,
      '`&impl Speak` means "a reference to any type that implements the trait Speak". Rock has no `impl Speak for Rock`, so the call is rejected at compile time with E0277: the trait bound `Rock: Speak` is not satisfied.',
      undefined,
      { error: { code: 'E0277', line: 9 } },
    ),
    explain(
      'A trait is a set of methods a type can promise',
      'A trait declares methods (a contract); `impl Trait for Type` gives a type its own versions. A trait method may have a default body, which implementors may keep or override. Calling `x.speak()` works for any type that has the impl. `fn intro(x: &impl Speak)` accepts any such type; the same thing written with a bound is `fn intro<T: Speak>(x: &T)` (the next lesson). Common traits can be derived: `#[derive(Debug, Clone)]` writes the impl for you.',
      traitsSnippet,
      'Woof / Cat makes a sound',
    ),
    explainCE(
      'The orphan rule',
      'You may implement a trait for a type only if the trait or the type is yours (defined in your crate). `Display` and `Vec<i32>` both belong to the standard library, so `impl Display for Vec<i32>` is rejected with E0117, "only traits defined in the current crate can be implemented for types defined outside of the crate". Without the rule, two crates could give the same type conflicting impls. The usual workaround is a new type of your own that wraps the foreign one.',
      trOrphan,
      { code: 'E0117', line: 3 },
    ),
    watch(
      'Follow the snippet. Dog and Cat are empty structs that implement Speak. Dog gives its own `speak`, so it shows Woof. Cat only gives `name`, so it uses the default `speak`, which builds a sentence from `self.name()`. `intro` takes `&impl Speak` and calls speak, and which version runs depends on the type passed in; the compiler picks it when it builds.',
      'Woof / Cat makes a sound',
    ),
    gotcha(
      'An impl must provide every method that has no default. `impl Speak for Dog {}` leaves out `speak`, so rustc rejects it with E0046, "not all trait items implemented, missing: `speak`". The message lists what is missing. Methods with a default body may be left out.',
      trMissing,
      undefined,
      { code: 'E0046', line: 5 },
    ),
    recap(
      'A trait declares methods; `impl Trait for Type` provides them; a default body can be overridden.',
      '`impl Trait` in a parameter accepts any implementing type; a missing impl is E0277, a missing method in an impl is E0046.',
      'The orphan rule: implement a trait for a type only if the trait or the type is yours (E0117).',
      '#[derive(...)] writes the impl of common traits for you.',
    ),
  ],

  // ------------------------------------------------------------ rust-generics
  'rust-generics': [
    guess(
      'A guess first. A generic function compares two values of any type T. What happens when this is built?',
      geNoBound,
      ['It shows 8', 'It shows 3', 'rustc rejects line 2: `>` is not known to work on T (E0369)', 'It panics'],
      2,
      'A generic function must work for every T, and the compiler knows nothing about T unless you say so. Not every type can be compared with `>`, so line 2 is rejected: E0369, binary operation `>` cannot be applied to type `T`. The fix is a bound: `T: PartialOrd`.',
      undefined,
      { error: { code: 'E0369', line: 2 } },
    ),
    explain(
      'Generic functions and bounds',
      'A function can take a type parameter: `fn largest<T: PartialOrd + Copy>(items: &[T]) -> T` works for any T that satisfies its bounds, here comparable and copyable. The bound after the colon lists the traits T must implement, joined with `+`; a long list reads better in a `where` clause: `fn f<T>(x: T) where T: Debug + Clone`. Inside the function you may only do what the bounds allow.',
      L('fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {', '    let mut best = items[0];', '    for &x in items {', '        if x > best {', '            best = x;', '        }', '    }', '    best', '}', '', 'fn main() {', '    println!("{} {}", largest(&[3, 9, 4]), largest(&[1.5, 0.5]));', '}'),
      '9 1.5',
    ),
    explain(
      'Generic structs, monomorphization, turbofish',
      '`struct Pair<T> { a: T, b: T }` holds two values of one type, and `impl<T: PartialOrd + Display> Pair<T>` adds methods for the types that satisfy the bounds. Generics cost nothing at run time: the compiler makes a separate copy of the code for every type actually used (monomorphization), so `largest::<i32>` and `largest::<f64>` are two ordinary functions. When inference cannot choose, name the type with the turbofish: `"5".parse::<i32>()`, `Vec::<u8>::new()`. `PhantomData<T>` marks a type parameter that no field uses (reading only for now).',
      L('use std::marker::PhantomData;', '', 'struct Pair<T> { a: T, b: T }', 'struct Id<T> { raw: u32, _kind: PhantomData<T> }', 'struct User;', '', 'fn main() {', '    let p = Pair { a: "x", b: "y" };', '    let id: Id<User> = Id { raw: 7, _kind: PhantomData };', '    let n = "42".parse::<u8>().unwrap();', '    let v = Vec::<u8>::new();', '    println!("{} {} {} {}", p.a, p.b, id.raw, n as usize + v.len());', '}'),
      'x y 7 42',
    ),
    watch(
      'Follow the snippet. `largest(&[3, 9, 4])` is instantiated with T = i32 and returns 9; with decimals T = f64 and it returns 1.5 (`{:.1}` shows one place). The Pair of text values compares "x" and "y" with `>`, which works because &str is PartialOrd, and shows the larger, y. Each call used a different copy of the generic code, made at compile time.',
      '9 1.5\ny',
    ),
    gotcha(
      'When nothing says which type a generic should be, rustc asks. `Vec::new()` could be a vector of anything, and `v.len()` does not decide it: E0282, "type annotations needed for `Vec<_>`". Write `let v: Vec<i32> = Vec::new();`, or use the vector so its item type is fixed.',
      geInfer,
      undefined,
      { code: 'E0282', line: 2 },
    ),
    recap(
      'A type parameter `<T: Bound>` makes a function or struct work for many types; bounds say what T can do (E0369 without them).',
      '`where` clauses carry long bounds; `impl<T: Bound> Struct<T>` gives methods only to types that qualify.',
      'The compiler makes one copy per type used (monomorphization): generics are free at run time.',
      'Name the type with the turbofish `::<T>` or an annotation when it cannot be inferred (E0282).',
    ),
  ],

  // ------------------------------------------------------------ rust-std-traits
  'rust-std-traits': [
    guess(
      'A guess first. What happens when this program is built?',
      stFloats,
      ['It shows [1.0, 2.5]', 'It shows [2.5, 1.0]', 'rustc rejects line 3: f64 is not Ord (E0277)', 'It panics'],
      2,
      'Sorting needs a total order: every pair must be comparable. Floating-point has NaN, which is not less than, equal to or greater than anything, so f64 only implements PartialOrd, not Ord, and `sort()` needs Ord: E0277. Use `sort_by` with `partial_cmp` instead.',
      undefined,
      { error: { code: 'E0277', line: 3 } },
    ),
    explain(
      'Debug, Display, Clone, Copy, Default',
      '`Debug` is for programmers ({:?}) and is almost always derived. Display is for people ({}), and you write it by hand. `Clone` makes an explicit copy and `Copy` makes it implicit (types with owned memory cannot be Copy). `Default` gives `Type::default()`: zeros, empty strings, empty vectors. The derive list on a struct is usually `Debug, Clone, PartialEq`, and more as needed.',
      L('use std::fmt;', '', '#[derive(Debug, Clone, Default)]', 'struct User { name: String, age: u32 }', '', 'impl fmt::Display for User {', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {', '        write!(f, "{} ({})", self.name, self.age)', '    }', '}', '', 'fn main() {', '    let u = User { name: "Ann".to_string(), ..Default::default() };', '    println!("{u} {:?} {}", u.clone(), User::default().age);', '}'),
      'Ann (0) User { name: "Ann", age: 0 } 0',
    ),
    explain(
      'Equality, order, hash: and the float caveat',
      '`PartialEq` gives `==`; `Eq` adds the promise that equality is total (a value equals itself). `PartialOrd` gives `<` and `>`, `Ord` the total order that `sort`, `max` and BTreeMap need; `Hash` lets a value be a HashMap key, and equal values must hash equally (derive `Hash` and `Eq` together). Floats are `PartialEq` and `PartialOrd` only, because NaN != NaN, so you cannot sort or hash them directly: use `sort_by(|a, b| a.partial_cmp(b).unwrap())` (it panics on NaN) or `sort_by(f64::total_cmp)`. Derived Ord compares fields in order, top to bottom.',
      L('#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]', 'struct Ver { major: u32, minor: u32 }', '', 'fn main() {', '    let mut v = vec![Ver { major: 1, minor: 9 }, Ver { major: 1, minor: 2 }];', '    v.sort();', '    println!("{:?}", v[0]);', '    let mut f = vec![2.5, 1.0];', '    f.sort_by(|a, b| a.partial_cmp(b).unwrap());', '    println!("{:?}", f);', '}'),
      'Ver { major: 1, minor: 2 }\n[1.0, 2.5]',
    ),
    explain(
      'Conversions and operators',
      '`From<T>` converts a value, and gives you `Into` for free; `TryFrom` is the fallible version (it returns a Result). `AsRef<str>` accepts anything that can be viewed as a &str, so a function can take both String and &str. Operators are traits too: `a + b` calls `Add::add`, `a == b` calls `PartialEq::eq`, and you can implement them for your own types. `Deref` makes a wrapper behave like the thing inside; `Iterator` is previewed in Chapter 4.',
      stdSnippet,
      'V2 { x: 4, y: 6 } true',
    ),
    watch(
      'Follow the snippet. V2 derives Debug, Clone, Copy, PartialEq and Default. `V2::from((1, 2))` builds (1, 2) through the From impl; `V2::default()` is (0, 0); `(3, 4).into()` is the same From in the other direction, with the type inferred from the `+`. Each `+` calls the Add impl, summing the fields to (4, 6), and `a == V2 { x: 4, y: 6 }` uses the derived PartialEq: true.',
      'V2 { x: 4, y: 6 } true',
    ),
    gotcha(
      'A type is sortable only if it implements Ord. `Card` derives nothing, so `hand.sort()` is rejected with E0277, "the trait bound `Card: Ord` is not satisfied". Derive `PartialEq, Eq, PartialOrd, Ord` on it, or sort with `sort_by_key(|c| c.rank)`.',
      stNoOrd,
      undefined,
      { code: 'E0277', line: 5 },
    ),
    recap(
      'Derive Debug, Clone, PartialEq and friends; implement Display by hand; Default gives zero values.',
      'PartialEq/Eq (==), PartialOrd/Ord (< and sort), Hash (map keys): floats are not Eq, Ord or Hash because of NaN (E0277 when sorting them).',
      'From/Into, TryFrom, AsRef convert; operators are traits such as Add.',
      'A trait bound that is not met is E0277: read which type lacks which trait.',
    ),
  ],
};
