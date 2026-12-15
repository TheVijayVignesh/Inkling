// Rust Chapter 3 · Traits and generics (2/2): rust-trait-objects, rust-assoc-types. Facts follow the Rust Book ch. 18.2 and 20.2, the Reference
// (dyn compatibility, impl Trait, coherence), the edition guide (RPIT lifetime capture, edition 2024) and the error index (E0038, E0782, E0308, E0119).
// Trait upcasting coercion is stable since Rust 1.86.
import { L, guess, explain, explainCE, watch, gotcha, recap, book, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-trait-objects': [book('ch18-02-trait-objects.html', 'Using trait objects that allow for values of different types'), reference('items/traits.html#dyn-compatibility', 'Dyn compatibility'), errorCode('E0038', 'trait is not dyn compatible'), errorCode('E0782', 'trait objects must include dyn')],
  'rust-assoc-types': [book('ch20-02-advanced-traits.html', 'Advanced traits: associated types, supertraits'), reference('types/impl-trait.html', 'impl trait'), errorCode('E0308', 'mismatched types'), errorCode('E0119', 'conflicting implementations')],
};

// ---------------------------------------------------------------- rust-trait-objects
export const objectsSnippet = L(
  'trait Shape { fn area(&self) -> f64; fn name(&self) -> String { "shape".to_string() } }',
  'struct Sq(f64);',
  'struct Circle(f64);',
  'impl Shape for Sq {',
  '    fn area(&self) -> f64 { self.0 * self.0 }',
  '    fn name(&self) -> String { "square".to_string() }',
  '}',
  'impl Shape for Circle { fn area(&self) -> f64 { 3.0 * self.0 * self.0 } }',
  'fn total(shapes: &[Box<dyn Shape>]) -> f64 {',
  '    let mut t = 0.0;',
  '    for s in shapes { t += s.area(); }',
  '    t',
  '}',
  'fn main() {',
  '    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Sq(2.0)), Box::new(Circle(1.0))];',
  '    println!("{} {}", total(&shapes), shapes[0].name());',
  '}',
);
const obSend = L('use std::thread;', 'fn main() {', '    let job: Box<dyn Fn() + Send> = Box::new(|| println!("hi"));', '    let bad: Box<dyn Fn()> = Box::new(|| println!("no"));', '    thread::spawn(move || job()).join().unwrap();', '    thread::spawn(move || bad()).join().unwrap();', '}');
const obNoDyn = L('trait Shape { fn area(&self) -> f64; }', 'struct Sq(f64);', 'impl Shape for Sq { fn area(&self) -> f64 { self.0 } }', 'fn main() {', '    let s: Box<Shape> = Box::new(Sq(2.0));', '    println!("{}", s.area());', '}');
const obNotCompat = L('trait Cloner {', '    fn dup(&self) -> Self;', '}', 'fn use_it(_x: &dyn Cloner) {}', 'fn main() {}');

// ---------------------------------------------------------------- rust-assoc-types
export const assocSnippet = L(
  'use std::fmt::Display;',
  '',
  'trait Container {',
  '    type Item;',
  '    fn first(&self) -> Option<&Self::Item>;',
  '}',
  'struct Words(Vec<String>);',
  'impl Container for Words {',
  '    type Item = String;',
  '    fn first(&self) -> Option<&String> { self.0.first() }',
  '}',
  'trait Named { const KIND: &\'static str; }',
  'impl Named for Words { const KIND: &\'static str = "words"; }',
  'fn label(n: i32) -> impl Display { format!("#{n}") }',
  'fn main() {',
  '    let w = Words(vec!["a".to_string()]);',
  '    println!("{:?} {} {}", w.first(), Words::KIND, label(7));',
  '}',
);
const asTwo = L('use std::fmt::Display;', '', 'fn pick(big: bool) -> impl Display {', '    if big { 1 } else { "one" }', '}', '', 'fn main() {', '    println!("{}", pick(true));', '}');
const asConflict = L('trait Describe {', '    fn describe(&self) -> String;', '}', 'impl<T: std::fmt::Debug> Describe for T {', '    fn describe(&self) -> String { format!("<{:?}>", self) }', '}', 'impl Describe for i32 {', '    fn describe(&self) -> String { "int".to_string() }', '}', 'fn main() {', '    println!("{}", 5.describe());', '}');

export default {
  // ------------------------------------------------------------ rust-trait-objects
  'rust-trait-objects': [
    guess(
      'A guess first. A trait method returns Self. Can the trait be used as a `dyn` type? What happens when this is built?',
      obNotCompat,
      ['It builds and shows nothing', 'rustc rejects line 4: the trait is not dyn compatible (E0038)', 'It panics', 'rustc asks for a lifetime'],
      1,
      'A `dyn Cloner` hides the concrete type, but `dup` returns `Self`, a size that depends on the hidden type. The compiler cannot build a call through a vtable for that, so the trait is not "dyn compatible" (formerly "object safe"): E0038 at the first use as `dyn Cloner`.',
      undefined,
      { error: { code: 'E0038', line: 4 } },
    ),
    explain(
      'dyn Trait: one type for many types',
      'Generics need one concrete type per use. A trait object, `dyn Shape`, stands for "some type that implements Shape, decided at run time", so a Vec can mix squares and circles: `Vec<Box<dyn Shape>>`. It must sit behind a pointer (`Box<dyn Shape>`, `&dyn Shape`), because its size is unknown. (`Box<T>` puts a value on the heap; Chapter 5.) The pointer is two words wide: the data, and a pointer to a vtable, a table of the type\'s method addresses.',
      objectsSnippet,
      '7 square',
    ),
    explain(
      'Static or dynamic dispatch',
      'A generic call `f<T: Shape>(x: &T)` is resolved when the program is built: the compiler makes a copy for each T and can inline the call (static dispatch, fastest, bigger binary). A `&dyn Shape` call looks the method up in the vtable at run time (dynamic dispatch: one copy of the code, one indirect call, no inlining, and the types can differ at run time). Choose generics for speed and `dyn` for a mixed collection or less code.',
      L('trait Shape { fn area(&self) -> f64; }', 'struct Sq(f64);', 'struct Tri(f64, f64);', 'impl Shape for Sq { fn area(&self) -> f64 { self.0 * self.0 } }', 'impl Shape for Tri { fn area(&self) -> f64 { self.0 * self.1 / 2.0 } }', 'fn fast<T: Shape>(x: &T) -> f64 { x.area() }', 'fn flexible(x: &dyn Shape) -> f64 { x.area() }', 'fn main() {', '    let items: [&dyn Shape; 2] = [&Sq(3.0), &Tri(4.0, 5.0)];', '    println!("{} {}", fast(&Sq(2.0)), flexible(items[1]));', '}'),
      '4 10',
    ),
    explainCE(
      'dyn must be written',
      'Since edition 2021, a trait object must be spelled with the word `dyn`: `Box<dyn Shape>`. Writing `Box<Shape>` is rejected with E0782, "expected a type, found a trait", and a help line adds `dyn`. The keyword is there so that a trait object is visibly different from a type.',
      obNoDyn,
      { code: 'E0782', line: 5 },
    ),
    explainCE(
      'What a trait object promises: Send and \'static',
      '`Box<dyn Trait>` really means `Box<dyn Trait + \'static>`: the hidden type may not hold short-lived borrows (write `dyn Trait + \'a` to allow them). The auto traits are part of the type too: `Box<dyn Fn()>` is not `Send`, even if the closure inside is, because the type does not say so. A job queue that crosses threads therefore stores `Box<dyn FnOnce() + Send + \'static>`. Here the second spawn is rejected with E0277, "`dyn Fn()` cannot be sent between threads safely".',
      obSend,
      { code: 'E0277', line: 6 },
    ),
    explain(
      'Dyn compatibility and upcasting',
      'A trait can be `dyn` only if the vtable can serve every method: no method may use `Self` outside its `self` receiver (so neither `-> Self` nor `other: &Self`), lack a receiver, or be generic over a type, unless it opts out with `where Self: Sized`. Since Rust 1.86 you may also coerce a `&dyn Sub` into a `&dyn Super` when `trait Sub: Super` (trait upcasting).',
      L('trait Animal { fn name(&self) -> String; }', 'trait Dog: Animal { fn bark(&self) -> String; }', 'struct Rex;', 'impl Animal for Rex { fn name(&self) -> String { "Rex".to_string() } }', 'impl Dog for Rex { fn bark(&self) -> String { "woof".to_string() } }', 'fn main() {', '    let d: &dyn Dog = &Rex;', '    let a: &dyn Animal = d;', '    println!("{} {}", d.bark(), a.name());', '}'),
      'woof Rex',
    ),
    watch(
      'Follow the snippet. The vector holds two Boxes, each a pair of pointers: the data and the vtable of its own type. total goes through the vector and calls `area` on each; the vtable picks Sq\'s version for the first (2 * 2 = 4) and Circle\'s for the second (3 * 1 * 1 = 3), so the sum is 7. `shapes[0].name()` finds Sq\'s override: square. Circle has no `name`, so it would use the default.',
      '7 square',
    ),
    gotcha(
      'The trait must be usable as an object everywhere you name `dyn Trait`. A method that returns `Self` or has its own type parameter breaks the vtable, and rustc rejects the use with E0038, "the trait `Cloner` is not dyn compatible", and lists the reasons. Fix the trait (return a Box, or add `where Self: Sized` to the method), or use generics instead of `dyn`.',
      obNotCompat,
      undefined,
      { code: 'E0038', line: 4 },
    ),
    recap(
      '`dyn Trait` behind a pointer (Box<dyn T>, &dyn T) holds any implementor, chosen at run time through a vtable.',
      'Generics: static dispatch, one copy per type, inlined. dyn: dynamic dispatch, one copy, a mixed collection.',
      'You must write `dyn` (E0782); a method returning Self or generic over a type makes the trait not dyn compatible (E0038).',
      'Since 1.86, &dyn Sub coerces to &dyn Super (upcasting).',
    ),
  ],

  // ------------------------------------------------------------ rust-assoc-types
  'rust-assoc-types': [
    guess(
      'A guess first. A function returns `impl Display`, and the two branches return different types. What happens when this is built?',
      asTwo,
      ['It shows 1', 'It shows one', 'rustc rejects line 4: the branches have different types (E0308)', 'It panics'],
      2,
      '`impl Display` hides the type but there is still exactly one concrete type behind it, fixed at compile time. A number in one branch and text in the other are two types, so the `if` is rejected: E0308, "`if` and `else` have incompatible types". If you need either, return a `Box<dyn Display>`.',
      undefined,
      { error: { code: 'E0308', line: 4 } },
    ),
    explain(
      'Associated types and constants',
      'A trait can declare a type placeholder, an associated type: `trait Container { type Item; fn first(&self) -> Option<&Self::Item>; }`. Each implementor picks one: `type Item = String;`. The standard `Iterator` is the model: `type Item;` and `fn next(&mut self) -> Option<Self::Item>`. Compared with a generic parameter (`Container<T>`), an associated type means each type has exactly one answer, so callers need not name it. A trait can also hold constants: `const KIND: &\'static str;`.',
      assocSnippet,
      'Some("a") words #7',
    ),
    explain(
      'impl Trait in return position',
      '`fn label(n: i32) -> impl Display` means "I return some type that implements Display; the caller only sees that". There is still one real type, chosen by the function body; this hides it (and allows types that cannot be named). In edition 2024, such a return type automatically captures the lifetimes of all inputs; you can narrow that with the precise-capturing syntax `use<..>` (Rust 1.82).',
      L('use std::fmt::Display;', '', 'fn label(n: i32) -> impl Display { format!("#{n}") }', "fn first_word(s: &str) -> impl Display + '_ { s.split(' ').next().unwrap_or(\"\") }", '', 'fn main() {', '    println!("{} {}", label(7), first_word("good day"));', '}'),
      { output: '#7 good', skipOutputText: true },
    ),
    explain(
      'Blanket impls and supertraits',
      'An impl can cover many types at once: `impl<T: Debug> Describe for T` gives every Debug type the method, a blanket impl (the standard library does this for `ToString`, which every Display type gets). A trait can require another: `trait Pet: Named` means every Pet is also Named, so a Pet\'s methods may call Named\'s. The coherence rules keep it sound: two impls of one trait must never apply to the same type.',
      L('trait Describe { fn describe(&self) -> String; }', 'impl<T: std::fmt::Debug> Describe for T {', '    fn describe(&self) -> String { format!("<{:?}>", self) }', '}', 'trait Named { fn name(&self) -> String; }', 'trait Pet: Named { fn tag(&self) -> String { format!("pet {}", self.name()) } }', 'struct Dog;', 'impl Named for Dog { fn name(&self) -> String { "Rex".to_string() } }', 'impl Pet for Dog {}', 'fn main() {', '    println!("{} {} {}", 5.describe(), "x".describe(), Dog.tag());', '}'),
      '<5> <"x"> pet Rex',
    ),
    watch(
      'Follow the snippet. Words implements Container with `type Item = String`, so `first` returns an `Option<&String>`; the vector holds one item, so it is Some("a"). `Words::KIND` reads the constant from the Named impl: words. `label(7)` returns a String that main only knows as "something Display", and `{}` shows it: #7.',
      'Some("a") words #7',
    ),
    gotcha(
      'Two impls must never overlap. The blanket `impl<T: Debug> Describe for T` already covers `i32`, so a second, specific `impl Describe for i32` conflicts: E0119, "conflicting implementations of trait `Describe` for type `i32`". Stable Rust has no way to say "this one wins" (that feature, specialization, is still unstable), so it rejects any overlap. Drop one of them.',
      asConflict,
      undefined,
      { code: 'E0119', line: 7 },
    ),
    recap(
      'An associated type (type Item;) is chosen by each implementor; a generic parameter lets one type implement the trait many times.',
      '`impl Trait` as a return type hides one concrete type (E0308 if two different types are returned); edition 2024 captures input lifetimes.',
      'A blanket impl covers every type that meets a bound; a supertrait requires another trait.',
      'Impls must not overlap (E0119).',
    ),
  ],
};
