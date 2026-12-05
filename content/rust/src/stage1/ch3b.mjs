// Rust Chapter 3 · Traits and generics (2/2): checks for rust-trait-objects and rust-assoc-types. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { objectsSnippet, assocSnippet } from '../steps/ch3b.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const spawnBox = (ty, expr, pre) => L('use std::thread;', 'fn main() {', ...(pre ? ['    ' + pre] : []), `    let f: ${ty} = ${expr};`, '    thread::spawn(move || f()).join().unwrap();', '}');

// trait objects
const dynProg = (traitDef) => L('#![allow(dead_code)]', traitDef, 'fn f(_x: &dyn T) {}', 'fn main() {', '    println!("ok");', '}');
const boxNoDyn = L('trait Animal {', '    fn legs(&self) -> u32;', '}', 'struct Bird;', 'impl Animal for Bird {', '    fn legs(&self) -> u32 { 2 }', '}', 'fn main() {', '    let zoo: Vec<Box<Animal>> = vec![Box::new(Bird)];', '    println!("{}", zoo[0].legs());', '}');
const genericTrait = L('trait Tool {', '    fn run<U: std::fmt::Debug>(&self, u: U);', '}', 'fn pick(_t: &dyn Tool) {}', 'fn main() {}');
// assoc types
const twoTypes = L('use std::fmt::Display;', '', 'fn show(flag: bool) -> impl Display {', '    if flag { 10 } else { 2.5 }', '}', '', 'fn main() {', '    println!("{}", show(true));', '}');
const twoImpls = L('trait Hello { fn hi(&self) -> String; }', 'impl<T: Clone> Hello for T {', '    fn hi(&self) -> String { "clone".to_string() }', '}', 'impl Hello for String {', '    fn hi(&self) -> String { "string".to_string() }', '}', 'fn main() {', '    println!("{}", String::new().hi());', '}');
const rpit = (def) => L('#![allow(dead_code, unused_imports)]', 'use std::fmt::{Debug, Display};', def, 'fn main() {', '    println!("ok");', '}');

export default [
  // ------------------------------------------------------------ rust-trait-objects
  {
    concept: 'rust-trait-objects',
    lesson: {
      mentalModel:
        'A trait object, `dyn Trait` behind a pointer (Box<dyn T>, &dyn T), stands for any type that implements the trait, chosen at run time: the pointer carries the data address and a vtable of the type\'s methods. A generic call is resolved when building (static dispatch, one copy per type, can be inlined); a dyn call looks the method up at run time (one copy, a mixed collection possible). `dyn` must be written (E0782). Only dyn-compatible traits can be used: no method returning Self, taking Self or generic over a type without where Self: Sized (E0038). Since 1.86 &dyn Sub coerces to &dyn Super.',
      snippet: objectsSnippet,
      gotcha: 'A trait whose method returns Self or has a type parameter is not dyn compatible: E0038 at the first dyn use.',
    },
    questions: [
      po('a', 1, 'Each Box holds a different type behind the same trait. What does this program show?', L('trait Animal { fn legs(&self) -> u32; }', 'struct Bird;', 'struct Dog;', 'impl Animal for Bird { fn legs(&self) -> u32 { 2 } }', 'impl Animal for Dog { fn legs(&self) -> u32 { 4 } }', 'fn main() {', '    let zoo: Vec<Box<dyn Animal>> = vec![Box::new(Dog), Box::new(Bird), Box::new(Dog)];', '    let mut total = 0;', '    for a in &zoo { total += a.legs(); }', '    println!("{} {}", zoo.len(), total);', '}'), ['Each call goes to the type of that item.', 'Add 4 + 2 + 4.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0782). On which line does it report the trait object?', boxNoDyn),
        ['Line 1, the trait', 'Line 5, the impl', 'Line 9, the vector type', 'Line 10, the call'],
        2,
        ['Where is Animal used as a type?', 'The keyword that is missing goes in front of the trait name.'],
        { checks: [rejects(boxNoDyn, 'E0782', 9)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the trait cannot be used as `dyn Tool`. Which error code does it report? (Answer like E0000.)', genericTrait),
        ['E0038'],
        'text',
        ['The message says the trait is not dyn compatible.', 'The method has its own type parameter.'],
        { checks: [rejects(genericTrait, 'E0038', 4)] },
      ),
      po('d', 2, 'A default method is part of the vtable too. What does this program show?', L('trait Greeter {', '    fn name(&self) -> String;', '    fn greet(&self) -> String { format!("hi {}", self.name()) }', '}', 'struct A;', 'struct B;', 'impl Greeter for A { fn name(&self) -> String { "a".to_string() } }', 'impl Greeter for B {', '    fn name(&self) -> String { "b".to_string() }', '    fn greet(&self) -> String { "yo".to_string() }', '}', 'fn main() {', '    let all: [&dyn Greeter; 2] = [&A, &B];', '    for g in all { println!("{}", g.greet()); }', '}'), ['A keeps the default greet; B overrides it.', 'The array lists A first.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0782). Which one line should change so that it shows 2?',
        boxNoDyn,
        [9],
        { line: 9, text: '    let zoo: Vec<Box<dyn Animal>> = vec![Box::new(Bird)];' },
        '2',
        ['A trait object has to be marked as one.', 'Put a keyword in front of the trait name.'],
      ),
      fb('f', 3, 'Fill the blank so that the vector can hold any Animal.', L('trait Animal { fn legs(&self) -> u32; }', 'struct Bird;', 'impl Animal for Bird { fn legs(&self) -> u32 { 2 } }', 'fn main() {', '    let zoo: Vec<Box<___ Animal>> = vec![Box::new(Bird)];', '    println!("{}", zoo[0].legs());', '}'), [['dyn']], '2', ['The keyword marks a trait object.', 'It is short for dynamic.']),
      multi(
        'g',
        3,
        'Which of these traits can be used as `&dyn T`? (Each is declared as `trait T { ... }` and used in `fn f(_x: &dyn T) {}`.)',
        ['fn a(&self) -> i32;', 'fn a(&self) -> Self;', 'fn a<U>(&self, u: U);', 'fn a(&self); fn b() where Self: Sized;', 'fn a(&self, other: &Self);'],
        [0, 3],
        ['Self in a return type or an argument hides a size from the vtable.', 'where Self: Sized opts a method out of the vtable.'],
        {
          checks: [
            { code: dynProg('trait T { fn a(&self) -> i32; }'), output: 'ok' },
            rejects(dynProg('trait T { fn a(&self) -> Self; }'), 'E0038', 3),
            rejects(dynProg('trait T { fn a<U>(&self, u: U); }'), 'E0038', 3),
            { code: dynProg('trait T { fn a(&self); fn b() where Self: Sized; }'), output: 'ok' },
            rejects(dynProg('trait T { fn a(&self, other: &Self); }'), 'E0038', 3),
          ],
        },
      ),
      multi(
        'h',
        4,
        'Each program boxes a closure as `f` and then runs `thread::spawn(move || f()).join().unwrap();`. Which of these boxes can cross into the thread?',
        ['Box<dyn Fn() + Send>', 'Box<dyn Fn()>', "Box<dyn FnOnce() + Send + 'static>", 'Box<dyn Fn() + Send> built from a closure that captures an Rc', 'Box<dyn Fn() + Send + Sync>'],
        [0, 2, 4],
        ['The type of the box must itself say Send; the closure inside is not looked at.', 'A closure that captures an Rc is not Send, whatever the box says.'],
        {
          checks: [
            { code: spawnBox('Box<dyn Fn() + Send>', 'Box::new(|| println!("a"))'), output: 'a' },
            rejects(spawnBox('Box<dyn Fn()>', 'Box::new(|| println!("a"))'), 'E0277'),
            { code: spawnBox("Box<dyn FnOnce() + Send + 'static>", 'Box::new(|| println!("a"))'), output: 'a' },
            rejects(spawnBox('Box<dyn Fn() + Send>', 'Box::new(move || println!("{r}"))', 'let r = std::rc::Rc::new(1);'), 'E0277'),
            { code: spawnBox('Box<dyn Fn() + Send + Sync>', 'Box::new(|| println!("a"))'), output: 'a' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-assoc-types
  {
    concept: 'rust-assoc-types',
    lesson: {
      mentalModel:
        'An associated type (type Item;) is a placeholder that each implementor fixes once, as in Iterator::Item; a generic parameter would let one type implement the trait many times. Traits may also hold constants. impl Trait in return position hides one concrete type chosen by the function body (two different types are E0308; edition 2024 captures input lifetimes). A blanket impl covers every type that meets a bound, a supertrait requires another trait, and coherence forbids two impls that could apply to the same type (E0119).',
      snippet: assocSnippet,
      gotcha: 'A blanket impl overlaps a specific impl for a type it already covers: E0119.',
    },
    questions: [
      po('a', 1, 'An associated constant belongs to the implementing type. What does this program show?', L('trait Shape { const SIDES: u32; }', 'struct Tri;', 'struct Sq;', 'impl Shape for Tri { const SIDES: u32 = 3; }', 'impl Shape for Sq { const SIDES: u32 = 4; }', 'fn main() {', '    println!("{} {}", Tri::SIDES, Sq::SIDES * 2);', '}'), ['Each type picks its own value.', 'Double the square\'s count.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0308). On which line does it report the incompatible branches?', twoTypes),
        ['Line 3, the signature', 'Line 4, the if expression', 'Line 8, the call', 'Line 1, the use'],
        1,
        ['Where are the two different values produced?', 'impl Display still means one concrete type.'],
        { checks: [rejects(twoTypes, 'E0308', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because two impls apply to the same type. Which error code does it report? (Answer like E0000.)', twoImpls),
        ['E0119'],
        'text',
        ['The message says conflicting implementations.', 'String is Clone, so the blanket impl covers it.'],
        { checks: [rejects(twoImpls, 'E0119', 5)] },
      ),
      po('d', 2, 'A supertrait is available inside the sub-trait. What does this program show?', L('trait Named { fn name(&self) -> String; }', 'trait Loud: Named {', '    fn shout(&self) -> String { self.name().to_uppercase() }', '}', 'struct Cat;', 'impl Named for Cat { fn name(&self) -> String { "tom".to_string() } }', 'impl Loud for Cat {}', 'fn main() {', '    println!("{} {}", Cat.name(), Cat.shout());', '}'), ['shout calls name from the supertrait.', 'to_uppercase makes a new String.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows 10?',
        twoTypes,
        [4],
        { line: 4, text: '    if flag { 10 } else { 2 }' },
        '10',
        ['Both branches must have the same type.', 'Make the second branch a whole number too.'],
      ),
      fb('f', 3, 'Fill the blank with the name of the associated type that the impl chooses.', L('trait Source {', '    type Output;', '    fn get(&self) -> Self::Output;', '}', 'struct Five;', 'impl Source for Five {', '    type ___ = i32;', '    fn get(&self) -> i32 { 5 }', '}', 'fn main() {', '    println!("{}", Five.get());', '}'), [['Output']], '5', ['It is the name declared in the trait.', 'It says what the source gives out.']),
      multi(
        'g',
        3,
        'Which of these functions compile? (Each is defined at the top of a program that imports Debug and Display.)',
        ['fn f() -> impl Display { 5 }', 'fn f(b: bool) -> impl Display { if b { 1 } else { 2 } }', 'fn f(b: bool) -> impl Display { if b { 1 } else { "x" } }', 'fn f() -> impl Display { vec![1] }', 'fn f() -> impl Debug { vec![1] }'],
        [0, 1, 4],
        ['There must be exactly one concrete type behind impl Trait.', 'The type must really implement the named trait.'],
        {
          checks: [
            { code: rpit('fn f() -> impl Display { 5 }'), output: 'ok' },
            { code: rpit('fn f(b: bool) -> impl Display { if b { 1 } else { 2 } }'), output: 'ok' },
            rejects(rpit('fn f(b: bool) -> impl Display { if b { 1 } else { "x" } }'), 'E0308', 3),
            rejects(rpit('fn f() -> impl Display { vec![1] }'), 'E0277', 3),
            { code: rpit('fn f() -> impl Debug { vec![1] }'), output: 'ok' },
          ],
        },
      ),
    ],
  },
];
