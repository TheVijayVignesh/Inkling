// Rust Chapter 2 · Types, data and errors (1/2): rust-structs, rust-enums-match, rust-option, rust-result. Facts follow the Rust Book ch. 5,
// 6, 9 and the std docs for Option and Result; error codes from the error index (E0596, E0382, E0616, E0004, E0308, E0277).
import { L, guess, explain, explainCE, explainPanic, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-structs': [book('ch05-01-defining-structs.html', 'Defining and instantiating structs'), book('ch05-03-method-syntax.html', 'Method syntax'), errorCode('E0616', 'private field')],
  'rust-enums-match': [book('ch06-01-defining-an-enum.html', 'Defining an enum'), book('ch06-02-match.html', 'The match control flow construct'), errorCode('E0004', 'non-exhaustive patterns')],
  'rust-option': [book('ch06-01-defining-an-enum.html', 'The Option enum'), std('std/option/enum.Option.html', 'Option'), errorCode('E0308', 'mismatched types')],
  'rust-result': [book('ch09-02-recoverable-errors-with-result.html', 'Recoverable errors with Result'), std('std/result/enum.Result.html', 'Result'), errorCode('E0277', 'the ? operator in the wrong function')],
};

// ---------------------------------------------------------------- rust-structs
export const structsFull = L(
  '#[derive(Debug)]',
  'struct Rect { w: u32, h: u32 }',
  '',
  'impl Rect {',
  '    fn new(w: u32, h: u32) -> Rect { Rect { w, h } }',
  '    fn area(&self) -> u32 { self.w * self.h }',
  '    fn grow(&mut self, by: u32) { self.w += by; }',
  '}',
  '',
  'fn main() {',
  '    let mut r = Rect::new(3, 4);',
  '    r.grow(2);',
  '    println!("{} {:?}", r.area(), r);',
  '}',
);
const stBump = L('struct Counter {', '    n: u32,', '}', '', 'impl Counter {', '    fn bump(&mut self) {', '        self.n += 1;', '    }', '}', '', 'fn main() {', '    let c = Counter { n: 0 };', '    c.bump();', '    println!("{}", c.n);', '}');
const stUpdate = L('struct User {', '    name: String,', '    age: u32,', '}', '', 'fn main() {', '    let a = User { name: String::from("Ann"), age: 30 };', '    let b = User { age: 31, ..a };', '    println!("{} {}", a.name, b.age);', '}');
const stPrivate = L('mod shapes {', '    pub struct Pt {', '        x: i32,', '    }', '    impl Pt {', '        pub fn new() -> Pt {', '            Pt { x: 1 }', '        }', '    }', '}', '', 'fn main() {', '    let p = shapes::Pt::new();', '    println!("{}", p.x);', '}');

// ---------------------------------------------------------------- rust-enums-match
export const enumsSnippet = L(
  'enum Shape {',
  '    Circle(f64),',
  '    Rect { w: f64, h: f64 },',
  '    Dot,',
  '}',
  '',
  'fn area(s: &Shape) -> f64 {',
  '    match s {',
  '        Shape::Circle(r) => 3.0 * r * r,',
  '        Shape::Rect { w, h } => w * h,',
  '        Shape::Dot => 0.0,',
  '    }',
  '}',
  '',
  'fn main() {',
  '    println!("{} {}", area(&Shape::Circle(2.0)), area(&Shape::Rect { w: 2.0, h: 3.0 }));',
  '    println!("{}", area(&Shape::Dot));',
  '}',
);
const enNonEx = L('enum Light {', '    Red,', '    Yellow,', '    Green,', '}', '', 'fn main() {', '    let l = Light::Green;', '    let s = match l {', '        Light::Red => "stop",', '        Light::Green => "go",', '    };', '    println!("{s}");', '}');

// ---------------------------------------------------------------- rust-option
export const optionSnippet = L(
  'fn find_even(items: &[i32]) -> Option<i32> {',
  '    for &n in items {',
  '        if n % 2 == 0 {',
  '            return Some(n);',
  '        }',
  '    }',
  '    None',
  '}',
  '',
  'fn main() {',
  '    let found = find_even(&[3, 5, 8, 9]);',
  '    let missing = find_even(&[1, 3]);',
  '    println!("{:?} {:?}", found, missing);',
  '    println!("{} {}", found.unwrap_or(0), missing.unwrap_or(0));',
  '    println!("{:?}", found.map(|n| n * 10));',
  '}',
);
const opMismatch = L('fn half(n: i32) -> Option<i32> {', '    if n % 2 == 0 { Some(n / 2) } else { None }', '}', '', 'fn main() {', '    let n: i32 = half(8);', '    println!("{n}");', '}');

// ---------------------------------------------------------------- rust-result
export const resultSnippet = L(
  'use std::num::ParseIntError;',
  '',
  'fn parse_double(s: &str) -> Result<i32, ParseIntError> {',
  '    let n: i32 = s.trim().parse()?;',
  '    Ok(n * 2)',
  '}',
  '',
  'fn main() {',
  '    println!("{:?}", parse_double("21"));',
  '    match parse_double("abc") {',
  '        Ok(n) => println!("got {n}"),',
  '        Err(e) => println!("error: {e}"),',
  '    }',
  '}',
);
const reQuestion = L('fn main() {', '    let n: i32 = "5".parse()?;', '    println!("{n}");', '}');

export default {
  // ------------------------------------------------------------ rust-structs
  'rust-structs': [
    guess(
      'A guess first. A method that changes the struct is called on a variable. What happens when this is built?',
      stBump,
      ['It shows 1', 'It shows 0', 'rustc rejects line 13 (E0596)', 'It panics'],
      2,
      'bump takes `&mut self`, so calling it needs mutable access to c, but c was declared with a plain `let`. Same rule as for any variable: mutation needs `let mut c`. rustc reports E0596 on line 13.',
      undefined,
      { error: { code: 'E0596', line: 13 } },
    ),
    explain(
      'Named, tuple and unit structs',
      'A struct groups values under one name, with a named field for each. `struct User { name: String, age: u32 }` is made with `User { name: ..., age: ... }`, and read with a dot: `u.age`. A tuple struct has fields without names, `struct Meters(f64);`, read as `m.0`, and is good for giving a number its own type. A unit struct, `struct Marker;`, has no fields at all. A struct literal must give every field exactly once. Add `#[derive(Debug)]` above a struct to let `{:?}` show it.',
      L('struct User {', '    name: String,', '    age: u32,', '}', 'struct Meters(f64);', 'struct Marker;', '', 'fn main() {', '    let u = User { name: String::from("Ann"), age: 30 };', '    let m = Meters(2.5);', '    let _k = Marker;', '    println!("{} {} {}", u.name, u.age, m.0);', '}'),
      'Ann 30 2.5',
    ),
    explain(
      'Methods, self and associated functions',
      'Functions attached to a type go in an `impl` block. A method\'s first parameter is `self` in one of three forms: `&self` reads the value, `&mut self` changes it, and `self` consumes it (it moves). Call it with a dot: `r.area()`. A function with no self, such as `new`, is an associated function, called with `::` as `Rect::new(3, 4)`; by convention it builds the value. In a struct literal, `Rect { w, h }` is shorthand for `Rect { w: w, h: h }`.',
      structsFull,
      '20 Rect { w: 5, h: 4 }',
    ),
    explainCE(
      'Struct update syntax moves fields',
      '`User { age: 31, ..a }` makes a new User, taking every field you did not write from `a`. That is a move for fields that are not Copy: the String `name` goes into b, so `a.name` can no longer be used. rustc reports E0382, "borrow of moved value" and names the partly moved field. If you only needed the number, the Copy fields are copied and a stays whole.',
      stUpdate,
      { code: 'E0382', line: 9 },
    ),
    watch(
      'Follow the snippet and its main. `Rect::new(3, 4)` builds a Rect with w 3 and h 4. `r.grow(2)` takes `&mut self` and adds 2 to w, so r must be mut. `r.area()` reads through `&self` and gives 5 * 4 = 20. `{:?}` shows the struct as Debug prints it: its name and each field.',
      '20 Rect { w: 5, h: 4 }',
    ),
    gotcha(
      'Fields are private to the module they are written in, unless marked `pub`. `Pt` has a private field `x`, so code outside `mod shapes` cannot read `p.x`: E0616, "field `x` of struct `Pt` is private". Expose it with `pub x`, or add a method that returns it.',
      stPrivate,
      undefined,
      { code: 'E0616', line: 14 },
    ),
    recap(
      'A struct names its fields; tuple structs use .0 and .1; #[derive(Debug)] lets {:?} print it.',
      'Methods live in impl blocks: &self reads, &mut self changes (the variable must be mut: E0596), self consumes.',
      'Type::new(...) is an associated function called with ::; ..other moves the fields that are not Copy (E0382).',
      'Fields are private outside their module unless pub (E0616).',
    ),
  ],

  // ------------------------------------------------------------ rust-enums-match
  'rust-enums-match': [
    guess(
      'A guess first. An enum value is one of several named variants. What does this program show?',
      L('enum Cmd {', '    Go(u32),', '    Stop,', '}', '', 'fn main() {', '    for c in [Cmd::Go(5), Cmd::Stop] {', '        match c {', '            Cmd::Go(n) => println!("going {n}"),', '            Cmd::Stop => println!("stopped"),', '        }', '    }', '}'),
      ['going 5 only', 'going 5, then stopped', 'stopped, then going 5', 'rustc rejects it'],
      1,
      'The loop visits the two values in order. A `match` compares each with the patterns from the top: `Cmd::Go(n)` matches a Go variant and binds its number to n, and `Cmd::Stop` matches the other one.',
      'going 5\nstopped',
    ),
    explain(
      'Variants can carry data',
      'An enum is a type that is exactly one of several variants, and each variant may carry data of its own, in the shape of a tuple (`Circle(f64)`), a struct (`Rect { w, h }`) or nothing (`Dot`). `match` takes the value apart: each arm is a pattern, an arrow, and an expression, and the arm whose pattern fits runs, binding the carried data to names. All arms must give the same type of value.',
      enumsSnippet,
      '12 6\n0',
    ),
    explain(
      '_, if let, let else and matches!',
      'The pattern `_` matches anything and binds nothing, a catch-all for the arms you do not care about. For one pattern only, `if let Pat = value { ... }` is shorter than a match. `let Pat = value else { return };` binds on success and must leave (return, break, panic) if the pattern does not fit. `matches!(value, Pat)` is a bool: does the value fit the pattern? A guard works too: `matches!(n, Some(x) if x > 3)`.',
      L('enum Msg {', '    Say(String),', '    Move { x: i32 },', '}', '', 'fn main() {', '    let m = Msg::Say(String::from("hi"));', '    if let Msg::Say(t) = &m {', '        println!("{t}");', '    }', '    let m2 = Msg::Move { x: 3 };', '    let Msg::Move { x } = m2 else { return };', '    println!("{x} {}", matches!(m, Msg::Move { .. }));', '}'),
      'hi\n3 false',
    ),
    explain(
      'Order matters: unreachable patterns',
      'Arms are tried in order, so an arm that comes after a catch-all can never run. rustc does not stop you, but warns with the lint `unreachable_patterns`. The same lint appears when two arms overlap. Put the specific arms first and the `_` last.',
      L('fn main() {', '    let n = 3;', '    match n {', '        _ => println!("any"),', '        3 => println!("three"),', '    }', '}'),
      { output: 'any', warnings: ['unreachable_patterns'] },
    ),
    watch(
      'Follow the snippet. `area` takes a borrowed Shape and matches on it. For a Circle(2.0) the arm binds r and computes 3.0 * 2.0 * 2.0 = 12. For Rect with w 2 and h 3 it multiplies: 6. Dot has no data: 0. main shows the first two on one line and the Dot on the next. Every variant has an arm: the compiler checks that.',
      '12 6\n0',
    ),
    gotcha(
      'A `match` must cover every variant: the compiler checks exhaustiveness. Here Yellow is missing, so rustc rejects the match with E0004, "non-exhaustive patterns: `Light::Yellow` not covered". Add the arm, or end with `_ =>` if a default is truly what you mean. Adding a variant later makes every non-exhaustive match fail: that is the point.',
      enNonEx,
      undefined,
      { code: 'E0004', line: 9 },
    ),
    recap(
      'An enum is one of several variants, each with its own data (none, tuple-like or struct-like).',
      'match takes it apart, arm by arm, in order; every variant must be covered (E0004), `_` catches the rest.',
      'if let and let else are for one pattern; matches! gives a bool.',
      'An arm after a catch-all is unreachable (a warning); an enum is the natural way to write a state machine.',
    ),
  ],

  // ------------------------------------------------------------ rust-option
  'rust-option': [
    guess(
      'A guess first. A value that may be missing is an Option. What happens when this runs?',
      L('fn main() {', '    let v: Option<i32> = None;', '    println!("start");', '    println!("{}", v.unwrap());', '}'),
      ['It shows start and then 0', 'It shows start and then None', 'rustc rejects line 4', 'It shows start and then panics'],
      3,
      '`unwrap` means "give me the value, and stop the program if there is none". v is None, so the program panics at run time with "called `Option::unwrap()` on a `None` value", after start was already shown. Prefer ways to handle the missing case.',
      'start',
      { panic: 'called `Option::unwrap()` on a `None` value' },
    ),
    explain(
      'Option replaces null',
      'Rust has no null. A value that may be missing has type `Option<T>`, an enum with two variants: `Some(value)` and `None`. Because `Option<i32>` is a different type from `i32`, you cannot use it as a number until you have handled the None case: that is how Rust removes the "null pointer" bug. Handle it with `match`, `if let`, or the helpers below.',
      L('fn main() {', '    let a: Option<i32> = Some(5);', '    let b: Option<i32> = None;', '    match a {', '        Some(n) => println!("a is {n}"),', '        None => println!("a is empty"),', '    }', '    if let Some(n) = b {', '        println!("b is {n}");', '    }', '}'),
      'a is 5',
    ),
    explain(
      'Helpers: unwrap_or, map, and_then, ok_or',
      '`unwrap_or(d)` gives the value or the default d. `map(f)` changes the value inside a Some and leaves None alone (`|n| n * 10` is a small function written inline, a closure; Chapter 4 explains them). `and_then(f)` is for a step that itself may give None. `or(other)` takes the other Option if this one is None. `ok_or(e)` turns an Option into a Result, using e as the error (the next lesson).',
      L('fn main() {', '    let a = Some(4);', '    let b: Option<i32> = None;', '    println!("{:?} {:?}", a.map(|n| n + 1), b.map(|n| n + 1));', '    println!("{:?}", a.and_then(|n| if n > 3 { Some(n * 2) } else { None }));', '    println!("{:?} {}", b.or(Some(9)), b.unwrap_or(0));', '    println!("{:?}", b.ok_or("missing"));', '}'),
      'Some(5) None\nSome(8)\nSome(9) 0\nErr("missing")',
    ),
    explain(
      '? and as_ref: moving on without unwrapping',
      'In a function that itself returns an Option, `?` on an Option gives the value inside Some, or returns None from the function at once. `as_ref()` turns `&Option<T>` into `Option<&T>`, so you can look inside without moving it, and `as_deref()` does the same to give `Option<&str>` from an `Option<String>`.',
      L('fn double_first(v: &[i32]) -> Option<i32> {', '    let f = v.first()?;', '    Some(f * 2)', '}', '', 'fn main() {', '    println!("{:?} {:?}", double_first(&[4, 5]), double_first(&[]));', '    let name: Option<String> = Some(String::from("Ann"));', '    println!("{:?} {:?}", name.as_deref(), name);', '}'),
      'Some(8) None\nSome("Ann") Some("Ann")',
    ),
    watch(
      'Follow the snippet. find_even returns the first even number as Some, or None when it falls off the end. For [3, 5, 8, 9] the answer is Some(8); for [1, 3] it is None. unwrap_or(0) turns the two into 8 and 0. `found.map(|n| n * 10)` changes the number inside the Some to 80 and would leave a None untouched.',
      'Some(8) None\n8 0\nSome(80)',
    ),
    gotcha(
      'An `Option<i32>` is not an `i32`. half returns an Option because an odd number has no half, so putting its result in an `i32` variable is E0308, "expected `i32`, found `Option<i32>`". The compiler is making you decide what happens on None: unwrap_or, match, `?`, or an explicit panic.',
      opMismatch,
      undefined,
      { code: 'E0308', line: 6 },
    ),
    recap(
      'Option<T> is Some(value) or None; there is no null, and Option<i32> cannot be used as an i32 (E0308).',
      'Handle it with match, if let, unwrap_or, map, and_then, or, ok_or.',
      '? inside a function returning Option gives the value or returns None early.',
      'unwrap() on None panics; prefer handling the missing case.',
    ),
  ],

  // ------------------------------------------------------------ rust-result
  'rust-result': [
    guess(
      'A guess first. main may return a Result. What happens when this program runs?',
      L('fn main() -> Result<(), String> {', '    println!("start");', '    Err(String::from("boom"))', '}'),
      ['It shows start and exits with code 0', 'It shows start, prints an error and exits with code 1', 'rustc rejects it', 'It panics (exit code 101)'],
      1,
      'When main returns an Err, the program prints `Error: ` and the Debug form of the error to stderr and exits with code 1. It is not a panic (101): it is the normal way for a command to fail.',
      'start',
      { exit: 1, stderr: 'Error: "boom"' },
    ),
    explain(
      'Result: a value or an error',
      '`Result<T, E>` is an enum with two variants: `Ok(value)` for success and `Err(error)` for failure. A function that can fail returns one, and the caller must look at it (a Result that is ignored earns the `unused_must_use` warning). `match` handles both cases. Unlike an exception, a Result is an ordinary value: the failure path is visible in the type.',
      resultSnippet.replace(/\n$/, ''),
      'Ok(42)\nerror: invalid digit found in string',
    ),
    explain(
      '? returns the error for you',
      'Inside a function that returns a Result, `?` after an expression that is a Result means: if it is Ok, give the value; if it is Err, return that Err from this function at once. It replaces a long match. `map_err(f)` changes the error on the way out, to fit the function\'s error type. `unwrap` and `expect("why")` stop the program on an Err: fine in examples and tests, wrong for input you do not control.',
      L('fn half(s: &str) -> Result<i32, String> {', '    let n: i32 = s.parse().map_err(|_| format!("not a number: {s}"))?;', '    Ok(n / 2)', '}', '', 'fn main() {', '    println!("{:?}", half("10"));', '    println!("{:?}", half("ten"));', '}'),
      'Ok(5)\nErr("not a number: ten")',
    ),
    explainPanic(
      'expect and unwrap on an Err',
      'When the Result is an Err, `unwrap` and `expect` panic. The message includes the error value, and `expect` also adds your text, which tells the next reader what you assumed. After the panic nothing else runs. In a real program, reserve them for cases that truly cannot fail.',
      L('fn main() {', '    println!("start");', '    let n: i32 = "abc".parse().expect("need a number");', '    println!("{n}");', '}'),
      'need a number',
      'start',
    ),
    watch(
      'Follow the snippet. For "21", trim and parse give Ok(21) and `?` unwraps it, so Ok(42) is returned and shown with {:?}. For "abc", parse gives an Err; `?` returns it immediately and the line `Ok(n * 2)` never runs. The match in main takes the Err arm and shows the error with {}: its text is "invalid digit found in string".',
      'Ok(42)\nerror: invalid digit found in string',
    ),
    gotcha(
      '`?` only works in a function whose own return type can carry the error. main here returns `()`, so there is nowhere to send an Err: rustc rejects the `?` with E0277, "the `?` operator can only be used in a function that returns `Result` or `Option`". Change the return type (main may return `Result<(), E>`), or handle the Result with match.',
      reQuestion,
      undefined,
      { code: 'E0277', line: 2 },
    ),
    recap(
      'Result<T, E> is Ok(value) or Err(error); a failure is a value, visible in the type.',
      '? returns early with the Err, or gives the Ok value; it needs a function that returns a Result (E0277 otherwise).',
      'map_err changes the error; unwrap and expect panic on an Err.',
      'main may return Result<(), E>: an Err prints to stderr and exits with code 1.',
    ),
  ],
};
