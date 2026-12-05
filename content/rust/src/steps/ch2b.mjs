// Rust Chapter 2 · Types, data and errors (2/2): rust-error-design, rust-patterns, rust-collections, rust-strings. Facts follow the Rust Book
// ch. 9, 18, 8 and the std docs (Error, Display, From, HashMap::entry, BTreeMap, str); codes from the error index (E0277, E0005, E0507, E0502, E0369, E0308).
// thiserror and anyhow are taught as reading only (docs.rs): they are never run (offline build, std only).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-error-design': [
    book('ch09-03-to-panic-or-not-to-panic.html', 'To panic! or not to panic!'),
    std('std/error/trait.Error.html', 'the Error trait'),
    std('std/convert/trait.From.html', 'the From trait (how ? converts errors)'),
    { title: 'docs.rs: thiserror and anyhow (reading only)', url: 'https://docs.rs/thiserror/latest/thiserror/' },
  ],
  'rust-patterns': [book('ch19-00-patterns.html', 'Patterns and matching'), reference('patterns.html', 'Patterns'), errorCode('E0005', 'refutable pattern in a let'), errorCode('E0507', 'moving out of a borrow')],
  'rust-collections': [book('ch08-00-common-collections.html', 'Common collections'), std('std/collections/index.html', 'std::collections'), errorCode('E0502', 'a mutable borrow while borrowed')],
  'rust-strings': [book('ch08-02-strings.html', 'Storing UTF-8 encoded text with strings'), std('std/primitive.str.html', 'str methods'), errorCode('E0369', 'binary operation on unsupported types')],
};

// ---------------------------------------------------------------- rust-error-design
export const errorSnippet = L(
  'use std::{fmt, num::ParseIntError};',
  '',
  '#[derive(Debug)]',
  'enum AppError { Empty, Bad(ParseIntError) }',
  '',
  'impl fmt::Display for AppError {',
  '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {',
  '        match self { AppError::Empty => write!(f, "empty"), AppError::Bad(e) => write!(f, "bad: {e}") }',
  '    }',
  '}',
  'impl std::error::Error for AppError {}',
  'impl From<ParseIntError> for AppError { fn from(e: ParseIntError) -> Self { AppError::Bad(e) } }',
  '',
  'fn parse(s: &str) -> Result<i32, AppError> {',
  '    if s.is_empty() { return Err(AppError::Empty); }',
  '    Ok(s.parse::<i32>()?)',
  '}',
  'fn main() { println!("{:?} {}", parse("7"), parse("x").unwrap_err()); println!("{}", parse("").unwrap_err()); }',
);
const errorDisplay = L(
  'use std::fmt;',
  '',
  '#[derive(Debug)]',
  'enum AppError { Empty, TooLong(usize) }',
  '',
  'impl fmt::Display for AppError {',
  '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {',
  '        match self {',
  '            AppError::Empty => write!(f, "empty"),',
  '            AppError::TooLong(n) => write!(f, "too long: {n}"),',
  '        }',
  '    }',
  '}',
  'impl std::error::Error for AppError {}',
  'fn main() {',
  '    let e: Box<dyn std::error::Error> = Box::new(AppError::TooLong(9));',
  '    println!("{e} / {:?}", AppError::Empty);',
  '}',
);
const edNoFrom = L('#[derive(Debug)]', 'struct MyErr;', '', 'fn run() -> Result<i32, MyErr> {', '    let n = "5".parse::<i32>()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{:?}", run());', '}');

// ---------------------------------------------------------------- rust-patterns
export const patternsSnippet = L(
  'struct Point { x: i32, y: i32 }',
  '',
  "fn describe(p: &Point) -> &'static str {",
  '    match p {',
  '        Point { x: 0, y: 0 } => "origin",',
  '        Point { x, y: 0 } if *x > 0 => "positive x axis",',
  '        Point { y: 0, .. } => "x axis",',
  '        _ => "elsewhere",',
  '    }',
  '}',
  '',
  'fn main() {',
  '    println!("{}", describe(&Point { x: 0, y: 0 }));',
  '    println!("{}", describe(&Point { x: 3, y: 0 }));',
  '    println!("{}", describe(&Point { x: -2, y: 0 }));',
  '    println!("{}", describe(&Point { x: 1, y: 1 }));',
  '}',
);
const paMove = L('fn take(o: &Option<String>) -> String {', '    match *o {', '        Some(s) => s,', '        None => String::new(),', '    }', '}', '', 'fn main() {', '    println!("{}", take(&Some(String::from("hi"))));', '}');
const paRefutable = L('fn main() {', '    let maybe: Option<i32> = Some(3);', '    let Some(n) = maybe;', '    println!("{n}");', '}');

// ---------------------------------------------------------------- rust-collections
export const collectionsSnippet2 = L(
  'use std::collections::{BTreeMap, HashSet};',
  '',
  'fn main() {',
  '    let mut v = vec![3, 1, 3, 2];',
  '    v.sort();',
  '    v.dedup();',
  '    v.retain(|n| *n != 2);',
  '    let mut counts = BTreeMap::new();',
  '    for w in ["b", "a", "b"] {',
  '        *counts.entry(w).or_insert(0) += 1;',
  '    }',
  '    let mut seen = HashSet::new();',
  '    seen.insert(5);',
  '    println!("{v:?} {counts:?} {}", seen.contains(&5));',
  '}',
);
const coMapBorrow = L('use std::collections::HashMap;', '', 'fn main() {', '    let mut m = HashMap::new();', '    m.insert("a", 1);', '    let first = m.get("a");', '    m.insert("b", 2);', '    println!("{:?}", first);', '}');

// ---------------------------------------------------------------- rust-strings
export const stringsSnippet = L(
  'fn main() {',
  '    let mut s = String::new();',
  '    s.push_str("héllo");',
  '    s.push(\'!\');',
  '    let parts = ["a", "b", "c"];',
  '    println!("{} {} {}", s, s.len(), s.chars().count());',
  '    println!("{}", parts.join("-"));',
  '    println!("{:?}", "  a, b ".trim().split(\',\').collect::<Vec<_>>());',
  '    println!("{:?} {}", s.find(\'l\'), s.replace("l", "L").to_uppercase());',
  '}',
);
const stAdd = L('fn main() {', '    let s = "a" + "b";', '    println!("{s}");', '}');
const stMismatch = L('fn shout(s: String) -> String {', '    s.to_uppercase()', '}', '', 'fn main() {', '    let name = String::from("ada");', '    println!("{}", shout(&name));', '}');

export default {
  // ------------------------------------------------------------ rust-error-design
  'rust-error-design': [
    guess(
      'A guess first. `Box<dyn Error>` can hold any error. What does this program show?',
      L('use std::error::Error;', '', 'fn run() -> Result<i32, Box<dyn Error>> {', '    let n: i32 = "x".parse()?;', '    Ok(n)', '}', '', 'fn main() {', '    match run() {', '        Ok(n) => println!("{n}"),', '        Err(e) => println!("failed: {e}"),', '    }', '}'),
      ['failed: invalid digit found in string', 'x', 'rustc rejects line 4: the error types differ', 'It panics'],
      0,
      'The parse error is converted into a `Box<dyn Error>` by `?` (through the standard `From` conversion), and `{e}` shows its message. A boxed error is the easy way to say "any error", and is common in small programs.',
      'failed: invalid digit found in string',
    ),
    explain(
      'A custom error is usually an enum',
      'A library names its failures with an enum, one variant for each kind: `AppError::Empty`, `AppError::Bad(ParseIntError)`. Two traits make it a good citizen: Display (how to show it to a person: one `fmt` method that writes into a formatter) and `std::error::Error` (all its methods have defaults, so an empty `impl` is enough; `source()` can name the error underneath). `#[derive(Debug)]` is required too. Callers can then `match` on the variants.',
      errorDisplay,
      'too long: 9 / Empty',
    ),
    explain(
      'From lets ? convert errors',
      '`?` does more than return early: on an Err it calls `From::from` to convert the error into the function\'s own error type. So `impl From<ParseIntError> for AppError` is all it takes for `s.parse::<i32>()?` to turn a parse error into `AppError::Bad`. Without that impl, `?` cannot convert and the build fails with E0277. `Box<dyn Error>` has this conversion ready for every error type.',
      L('use std::num::ParseIntError;', '', '#[derive(Debug)]', 'struct MyErr(String);', '', 'impl From<ParseIntError> for MyErr {', '    fn from(e: ParseIntError) -> MyErr { MyErr(e.to_string()) }', '}', '', 'fn run() -> Result<i32, MyErr> {', '    let n = "5x".parse::<i32>()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{}", run().unwrap_err().0);', '}'),
      'invalid digit found in string',
    ),
    explain(
      'source(): the chain of causes',
      'An error can say what caused it. `Error::source()` returns the underlying error (`None` by default), so a failure becomes a chain: "cannot save" because "disk full" because "write failed". A top-level handler walks the chain to show every cause, as the loop below does. By convention an error\'s own Display describes only its own layer and does not repeat the text of its source; `thiserror` (`#[source]`, `#[from]`) and `anyhow` fill `source()` in for you, and `Box<dyn Error>` keeps the chain intact.',
      L('use std::{error::Error, fmt};', '', '#[derive(Debug)]', 'struct Layer(u32, Option<Box<Layer>>);', 'impl fmt::Display for Layer {', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "layer {}", self.0) }', '}', 'impl Error for Layer {', "    fn source(&self) -> Option<&(dyn Error + 'static)> { self.1.as_deref().map(|l| l as _) }", '}', 'fn main() {', '    let e = Layer(1, Some(Box::new(Layer(2, None))));', '    let mut cur: Option<&dyn Error> = Some(&e);', '    while let Some(err) = cur { println!("{err}"); cur = err.source(); }', '}'),
      'layer 1\nlayer 2',
    ),
    explain(
      'Return an error, or panic?',
      'Return an `Err` for anything that can fail in normal use: bad input, a missing file, a network problem. The caller decides what to do. Panic (or `unwrap`/`expect`) only when a failure means a bug in your own code, such as a broken invariant, or in tests and quick examples. Library code should almost never panic on input it was given. In real projects the crates `thiserror` (derive the Display, Error and From impls from attributes) and `anyhow` (one catch-all error type with context messages) save the boilerplate: they are reading material here, as the course builds with the standard library only.',
    ),
    watch(
      'Follow the snippet and its main. `parse("7")` is Ok(7). `parse("x")` fails inside `s.parse::<i32>()`; the `?` converts the ParseIntError with the From impl into `AppError::Bad`, so the function returns that Err, and `unwrap_err()` takes the error out so Display shows "bad: " and the standard text. `parse("")` hits the explicit early return: AppError::Empty, shown as "empty".',
      'Ok(7) bad: invalid digit found in string\nempty',
    ),
    gotcha(
      'If the function\'s error type has no `From` impl for the error that `?` meets, rustc says E0277, "`?` couldn\'t convert the error to `MyErr`", and names the missing impl: `From<ParseIntError>` is not implemented for it. Add the impl, change the error type to `Box<dyn Error>`, or convert by hand with `map_err`.',
      edNoFrom,
      undefined,
      { code: 'E0277', line: 5 },
    ),
    recap(
      'Describe failures with an enum, implement Display and Error (Debug is derived), and callers can match on the variants.',
      '? converts the error with From: implement From<Inner> for your error type, or use Box<dyn Error>.',
      'Return Err for expected failures; panic only for bugs in your own code.',
      'thiserror and anyhow remove the boilerplate in real projects; they are reading-only in this course.',
    ),
  ],

  // ------------------------------------------------------------ rust-patterns
  'rust-patterns': [
    guess(
      'A guess first. A slice pattern can name the ends of a list. What does this program show?',
      L('fn main() {', '    let v = [10, 20, 30, 40];', '    match v {', '        [first, .., last] => println!("{first} {last}"),', '    }', '}'),
      ['10 40', '10 30', '10 20 30 40', 'rustc rejects it'],
      0,
      'The pattern `[first, .., last]` matches an array of any length of at least two, binds the first item to `first` and the last to `last`, and ignores the middle with `..`. Patterns can take apart data of any shape.',
      '10 40',
    ),
    explain(
      'Destructuring: patterns take data apart',
      'A pattern appears in `match` arms, `let`, `if let`, `for` and function parameters. It can take apart tuples, structs and enums, however deeply nested: `let ((a, b), c) = ((1, 2), 3);`, `Point { x, y }`, `Some(Shape::Circle(r))`. Names in a pattern bind the matching part; `_` ignores one part and `..` ignores all the rest. When you match through a reference (`&opt`), Rust binds the names as references too: "match ergonomics", so you need not write `ref`.',
      L('struct Pt { x: i32, y: i32 }', '', 'fn main() {', '    let ((a, b), c) = ((1, 2), 3);', '    let p = Pt { x: 5, y: 6 };', '    let Pt { x, .. } = p;', '    let opt = Some(String::from("hi"));', '    if let Some(s) = &opt {', '        println!("{a} {b} {c} {x} {s} {}", p.y);', '    }', '    println!("{opt:?}");', '}'),
      '1 2 3 5 hi 6\nSome("hi")',
    ),
    explain(
      'Guards, ranges, @ and |',
      'A pattern can be narrowed. `1..=9` matches a range, `3 | 5` matches either value, `if cond` after the pattern adds a guard, and `name @ pattern` binds the whole matched value to a name while also testing it. Arms with a guard do not count towards exhaustiveness, so you still need a catch-all.',
      L('fn kind(n: i32) -> String {', '    match n {', '        0 => "zero".to_string(),', '        3 | 5 => "three or five".to_string(),', '        d @ 1..=9 => format!("digit {d}"),', '        x if x < 0 => "negative".to_string(),', '        _ => "big".to_string(),', '    }', '}', '', 'fn main() {', '    println!("{} {} {} {}", kind(0), kind(5), kind(7), kind(-4));', '}'),
      'zero three or five digit 7 negative',
    ),
    explain(
      'Slice patterns',
      'A slice pattern matches the shape of an array or slice: `[a, b]` exactly two items, `[first, ..]` at least one, `[first, .., last]` at least two, `[head, rest @ ..]` the first item and a slice of the rest. They are neat for recursion and for checking "empty, one, or many".',
      L('fn describe(v: &[i32]) -> String {', '    match v {', '        [] => "empty".to_string(),', '        [one] => format!("one: {one}"),', '        [first, rest @ ..] => format!("{first} then {} more", rest.len()),', '    }', '}', '', 'fn main() {', '    println!("{}", describe(&[]));', '    println!("{}", describe(&[7]));', '    println!("{}", describe(&[1, 2, 3]));', '}'),
      'empty\none: 7\n1 then 2 more',
    ),
    explainCE(
      'Moving out of a borrow in a pattern',
      'Matching on `*o` looks through the reference to the Option itself, and binding `s` would move the String out of a value that is only borrowed: E0507, "cannot move out of `o.0` which is behind a shared reference". Match on the reference instead (`match o`): the binding then borrows and nothing moves (the function must then return the `&String`). Or clone first: `match o.clone()`.',
      paMove,
      { code: 'E0507', line: 2 },
    ),
    watch(
      'Follow the snippet. describe takes a borrowed Point. The first arm needs x and y both zero. The second binds x for a point on the x axis (y is 0) and its guard needs x to be positive: the point (3, 0) goes there. The third arm covers other points with y equal to 0, where `..` ignores the x field: (-2, 0). Anything else, such as (1, 1), reaches `_`.',
      'origin\npositive x axis\nx axis\nelsewhere',
    ),
    gotcha(
      'A `let` pattern must be irrefutable, meaning it matches every possible value. `Some(n)` does not match None, so `let Some(n) = maybe;` is E0005, "refutable pattern in local binding". Use `let ... else { ... }` when you can leave on failure, `if let` when you want to skip, or `match` to handle both.',
      paRefutable,
      undefined,
      { code: 'E0005', line: 3 },
    ),
    recap(
      'Patterns take data apart in match, let, if let, for and parameters: tuples, structs, enums, references and slices.',
      '`_` ignores one part, `..` ignores the rest, `x @ 1..=9` binds and tests, `|` is or, and `if` adds a guard.',
      'Match through a reference and the names become references; moving out of a borrow in a pattern is E0507.',
      'A let pattern must always match (E0005); use let else, if let or match for the others.',
    ),
  ],

  // ------------------------------------------------------------ rust-collections
  'rust-collections': [
    guess(
      'A guess first. A BTreeMap keeps its keys in order. What does this program show?',
      L('use std::collections::BTreeMap;', '', 'fn main() {', '    let mut m = BTreeMap::new();', '    m.insert("pear", 3);', '    m.insert("apple", 5);', '    m.insert("fig", 1);', '    println!("{:?}", m);', '}'),
      ['{"pear": 3, "apple": 5, "fig": 1}', '{"apple": 5, "fig": 1, "pear": 3}', '{"fig": 1, "apple": 5, "pear": 3}', 'The order changes from run to run'],
      1,
      'A BTreeMap is a sorted map: it iterates its keys in sorted order, whatever order they were inserted in. A HashMap does not: its order is unspecified and differs from run to run.',
      '{"apple": 5, "fig": 1, "pear": 3}',
    ),
    explain(
      'Vec: growth and housekeeping',
      'A `Vec` stores its items in one block of memory and grows by reserving more than it needs, so pushes are cheap on average; `with_capacity(n)` reserves room up front when you know the size. Useful methods: `sort`, `dedup` (removes repeats that are next to each other, so sort first), `retain(|x| ...)` (keep what the test accepts), `truncate`, `pop`, `insert`, `remove` (shifts the rest). `VecDeque` is a double-ended queue with fast push and pop at both ends.',
      L('fn main() {', '    let mut v = Vec::with_capacity(10);', '    v.push(3);', '    v.push(1);', '    v.push(3);', '    v.sort();', '    v.dedup();', '    println!("{:?} {}", v, v.capacity() >= 10);', '    v.retain(|n| *n > 1);', '    println!("{:?}", v);', '}'),
      '[1, 3] true\n[3]',
    ),
    explain(
      'HashMap and the entry API',
      '`HashMap<K, V>` finds a value by key quickly. `insert(k, v)` adds (or replaces), `get(&k)` returns an Option of a reference, `contains_key` and `remove` do what they say. The `entry` API handles "insert if missing, then change": `*m.entry(key).or_insert(0) += 1` finds the slot for key, puts 0 there if it was empty, and gives a `&mut` to the value, which `*` and `+=` increase. It is the standard word-count idiom. Keys need `Eq` and `Hash`.',
      L('use std::collections::HashMap;', '', 'fn main() {', '    let mut m = HashMap::new();', '    for w in ["a", "b", "a", "a"] {', '        *m.entry(w).or_insert(0) += 1;', '    }', '    println!("{} {:?} {}", m["a"], m.get("b"), m.contains_key("z"));', '}'),
      '3 Some(1) false',
    ),
    explain(
      'Ordered maps, sets, and unspecified order',
      '`BTreeMap` and `BTreeSet` keep keys sorted and are the choice when order matters. `HashSet` and `BTreeSet` hold each value once. A HashMap\'s iteration order is unspecified: it is different on different runs (the hasher is seeded), so never print one directly in a test or depend on its order. To get a stable order, sort the keys first (the `keys()` iterator and `collect` are explained in Chapter 4).',
      L('use std::collections::HashMap;', '', 'fn main() {', '    let mut m = HashMap::new();', '    m.insert("x", 1);', '    m.insert("y", 2);', '    let mut keys: Vec<_> = m.keys().collect();', '    keys.sort();', '    println!("{:?}", keys);', '}'),
      '["x", "y"]',
    ),
    watch(
      'Follow the snippet. sort puts the vector in order, [1, 2, 3, 3], dedup removes the repeated 3, and retain keeps what is not 2, leaving [1, 3]. The loop counts words in a BTreeMap with the entry idiom: b twice and a once, shown in key order. The set holds the single value 5, so contains(&5) is true.',
      '[1, 3] {"a": 1, "b": 2} true',
    ),
    gotcha(
      'A reference into a collection borrows the whole collection. `m.get("a")` returns a reference into the map, and while `first` is still used, inserting (which needs `&mut m`, and might move everything) is E0502. Copy the value out first (`m["a"]`, or `.copied()`), or finish with the reference before you change the map.',
      coMapBorrow,
      undefined,
      { code: 'E0502', line: 7 },
    ),
    recap(
      'Vec grows (with_capacity reserves); sort, dedup (after sorting), retain, truncate and pop keep it tidy; VecDeque works at both ends.',
      'HashMap is fast lookup by key; *m.entry(k).or_insert(0) += 1 counts; keys must be Eq + Hash.',
      'BTreeMap and BTreeSet keep keys sorted; HashMap and HashSet iterate in an unspecified, changing order.',
      'A reference into a collection borrows all of it: inserting while it is used is E0502.',
    ),
  ],

  // ------------------------------------------------------------ rust-strings
  'rust-strings': [
    guess(
      'A guess first. `find` gives the position of a character. What does this program show?',
      L('fn main() {', '    let s = "héllo";', '    println!("{:?}", s.find(\'l\'));', '}'),
      ['Some(2)', 'Some(3)', 'Some(1)', 'None'],
      1,
      'find returns the byte position, not the character number: h is one byte, é takes two bytes (positions 1 and 2), so the first l starts at byte 3. The answer is wrapped in Some because the character might be missing.',
      'Some(3)',
    ),
    explain(
      'Building strings',
      'A `String` grows with `push_str(&str)` and `push(char)`. `format!` builds one from pieces, `join` glues a list of strings with a separator, and `+` adds a `&str` onto the end of a String (consuming the left String). `to_uppercase`, `to_lowercase` and `replace` return a new String (the `to_ascii_` versions change only A to Z and leave `É` alone). Strings are UTF-8, so `len()` is bytes and `chars().count()` counts characters.',
      L('fn main() {', '    let mut s = String::from("rust");', '    s.push_str("acean");', '    s.push(\'s\');', '    let t = s.clone() + "!";', '    let words = ["a", "b"];', '    println!("{s} {t} {}", words.join("+"));', '    println!("{}", s.replace("a", "A").to_uppercase());', '}'),
      'rustaceans rustaceans! a+b\nRUSTACEANS',
    ),
    explain(
      'Looking inside: chars, bytes, char_indices',
      '`chars()` goes through the characters, `bytes()` through the raw bytes and `char_indices()` gives each character with the byte position where it starts, which is the safe way to slice. `trim`, `split`, `find`, `starts_with`, `contains` and `parse` are the everyday tools. (`chars` and `split` return iterators; `.collect()` gathers them into a Vec. Chapter 4 explains the machinery.)',
      L('fn main() {', '    let s = "héllo";', '    for (i, c) in s.char_indices() {', '        print!("{i}{c} ");', '    }', '    println!();', '    println!("{} {}", s.bytes().count(), s.chars().count());', '    println!("{:?}", "a, b ,c".split(\',\').collect::<Vec<_>>());', '}'),
      '0h 1é 3l 4l 5o \n6 5\n["a", " b ", "c"]',
    ),
    explainCE(
      'String, &String and &str are different types',
      'A function that takes `String` wants ownership, and `&name` is a `&String`: E0308, "expected `String`, found `&String`". Three fixes: pass `name.clone()` (an owned copy), pass `name` itself (move it), or change the parameter to `&str`, the usual choice when the function only reads: then a literal, a `&String` and a slice all work.',
      stMismatch,
      { code: 'E0308', line: 7 },
    ),
    watch(
      'Follow the snippet. s is "héllo!" (the push adds the exclamation mark): 7 bytes because é takes two, and 6 characters. join glues the list with hyphens. trim removes the outer spaces and split cuts at the comma, giving "a" and " b" (the space stays). find(\'l\') is a byte position, 3, and replace followed by to_uppercase gives HÉLLO!.',
      'héllo! 7 6\na-b-c\n["a", " b"]\nSome(3) HÉLLO!',
    ),
    gotcha(
      'Two `&str` values cannot be added. `+` needs a `String` on its left, because it appends to that String\'s memory, so `"a" + "b"` is E0369, "cannot add `&str` to `&str`". Write `format!("{}{}", a, b)`, `String::from(a) + b`, or `a.to_owned() + b`.',
      stAdd,
      undefined,
      { code: 'E0369', line: 2 },
    ),
    recap(
      'String grows with push_str and push; format!, join, + (String on the left), replace and to_uppercase build new text.',
      'len() is bytes; chars() are characters; char_indices() gives byte positions; find returns a byte index.',
      'Functions that only read take &str; &String converts to &str for free, but not to String (E0308).',
      '&str + &str is E0369; split, trim and parse are the everyday tools.',
    ),
  ],
};
