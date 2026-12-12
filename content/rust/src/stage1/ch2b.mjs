// Rust Chapter 2 · Types, data and errors (2/2): checks for rust-error-design, rust-patterns, rust-collections, rust-strings. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { errorSnippet, patternsSnippet, collectionsSnippet2, stringsSnippet } from '../steps/ch2b.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// error design
const strRun = L('fn run() -> Result<i32, String> {', '    let n: i32 = "5".parse()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{:?}", run());', '}');
const unitErr = L('struct Bad;', '', 'fn check(s: &str) -> Result<i32, Bad> {', '    let n: i32 = s.parse()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{}", check("1").is_ok());', '}');
const convProg = (def) => L(def, '', 'fn main() {', '    println!("{}", f().is_ok());', '}');
const fromProg = L('use std::num::ParseIntError;', '', '#[derive(Debug)]', 'struct Mine(String);', '', 'impl From<ParseIntError> for Mine {', '    fn from(e: ParseIntError) -> ___ {', '        Mine(e.to_string())', '    }', '}', '', 'fn f(s: &str) -> Result<i32, Mine> {', '    Ok(s.parse::<i32>()?)', '}', '', 'fn main() {', '    println!("{}", f("x").unwrap_err().0);', '}');
// patterns
const refutableFn = L('fn main() {', '    let items: Vec<i32> = vec![4];', '    let Some(first) = items.first();', '    println!("{first}");', '}');
const moveBad = L('fn take(o: &Option<String>) -> String {', '    match *o {', '        Some(s) => s,', '        None => String::new(),', '    }', '}', '', 'fn main() {', '    println!("{}", take(&Some(String::from("hi"))));', '}');
const patMatch = (pat) => L('fn main() {', '    let v = Some(7);', '    let r = match v {', `        ${pat} => "yes",`, '        _ => "no",', '    };', '    println!("{r}");', '}');
// collections
const vecBorrow = L('fn main() {', '    let mut v = vec![1, 2, 3];', '    let first = &v[0];', '    v.push(4);', '    println!("{first}");', '}');
const mapBorrow = L('use std::collections::HashMap;', '', 'fn main() {', '    let mut stock = HashMap::new();', '    stock.insert("pen", 3);', '    let pens = stock.get("pen");', '    stock.remove("pen");', '    println!("{:?}", pens);', '}');
const vecExpr = (e) => L('fn main() {', '    #[allow(unused_mut)]', '    let mut v = vec![5, 7, 7, 9];', `    let r = ${e};`, '    println!("{r}");', '}');
// strings
const addBad = L('fn main() {', '    let first = "Ada";', '    let last = "Lovelace";', '    let full = first + " " + last;', '    println!("{full}");', '}');
const shoutBad = L('fn shout(s: String) -> String {', '    s.to_uppercase()', '}', '', 'fn main() {', '    let name = String::from("ada");', '    let loud = shout(&name);', '    println!("{loud} {name}");', '}');

export default [
  // ------------------------------------------------------------ rust-error-design
  {
    concept: 'rust-error-design',
    lesson: {
      mentalModel:
        'Describe the failures of a function with an enum, one variant per kind, and give it Debug (derived), Display (how to show it to a person) and an empty impl of std::error::Error. ? converts the error it meets with From, so implement From<Inner> for your error type (E0277 if the impl is missing), or use Box<dyn Error>, which accepts any error. Return Err for failures that can happen in normal use; panic only for bugs in your own code. thiserror and anyhow remove the boilerplate in real projects.',
      snippet: errorSnippet,
      gotcha: '? needs a From impl from the error it meets to the function\'s error type; without it rustc says E0277.',
    },
    questions: [
      po('a', 1, 'Display decides how an error is shown with {}. What does this program show?', L('use std::fmt;', '', 'enum E { Low, High(u32) }', '', 'impl fmt::Display for E {', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {', '        match self {', '            E::Low => write!(f, "too low"),', '            E::High(n) => write!(f, "{n} is too high"),', '        }', '    }', '}', '', 'fn main() {', '    println!("{} / {}", E::Low, E::High(9));', '}'), ['Each variant writes its own text.', 'The High variant puts its number into the message.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report that the error cannot be converted?', edNoFromCheck()),
        ['Line 2, the struct', 'Line 5, the line with ?', 'Line 4, the signature', 'Line 10, the call'],
        1,
        ['Where is the error that has to be converted produced?', 'The conversion is requested by the ?.'],
        { checks: [rejects(edNoFromCheck(), 'E0277', 5)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the ? cannot turn a ParseIntError into the function\'s error type. Which error code does it report? (Answer like E0000.)', strRun),
        ['E0277'],
        'text',
        ['The message says ? couldn\'t convert the error.', 'Strings have no From impl for ParseIntError.'],
        { checks: [rejects(strRun, 'E0277', 2)] },
      ),
      po('d', 2, 'The From impl runs inside ?. What does this program show?', L('struct Wrapped(i32);', '', 'impl From<i32> for Wrapped {', '    fn from(n: i32) -> Wrapped { Wrapped(n * 10) }', '}', '', 'fn main() {', '    let w: Wrapped = 4.into();', '    let v = Wrapped::from(7);', '    println!("{} {}", w.0, v.0);', '}'), ['from builds the wrapper and multiplies by ten.', 'into calls the same conversion.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0277). Which one line should change so that it shows Ok(5)?',
        strRun,
        [1, 2],
        { line: 1, text: 'fn run() -> Result<i32, Box<dyn std::error::Error>> {' },
        'Ok(5)',
        ['A boxed error can hold any error.', 'Only the signature has to change.'],
      ),
      fb('f', 3, 'Fill the blank with the type that the From impl converts into, so that ? works in f.', fromProg, [['Mine', 'Self']], 'invalid digit found in string', ['It is the type the impl block is for.', 'Either its name or the word Self works.']),
      multi(
        'g',
        3,
        'Inside a function returning Result<i32, E>, `"5".parse::<i32>()?` converts a ParseIntError. For which types E does it compile?',
        ['Box<dyn std::error::Error>', 'String', 'std::num::ParseIntError', 'a type Mine with impl From<ParseIntError> for Mine', '()'],
        [0, 2, 3],
        ['? uses From: is there a conversion from ParseIntError to E?', 'Every type converts into itself.'],
        {
          checks: [
            { code: convProg('fn f() -> Result<i32, Box<dyn std::error::Error>> {\n    Ok("5".parse::<i32>()?)\n}'), output: 'true' },
            rejects(convProg('fn f() -> Result<i32, String> {\n    Ok("5".parse::<i32>()?)\n}'), 'E0277', 2),
            { code: convProg('fn f() -> Result<i32, std::num::ParseIntError> {\n    Ok("5".parse::<i32>()?)\n}'), output: 'true' },
            { code: convProg('struct Mine;\nimpl From<std::num::ParseIntError> for Mine {\n    fn from(_: std::num::ParseIntError) -> Mine { Mine }\n}\nfn f() -> Result<i32, Mine> {\n    Ok("5".parse::<i32>()?)\n}'), output: 'true' },
            rejects(convProg('fn f() -> Result<i32, ()> {\n    Ok("5".parse::<i32>()?)\n}'), 'E0277', 2),
          ],
        },
      ),
      po(
        'h',
        4,
        'source() points one layer down; the loop follows it until there is none. What does this program show?',
        L('use std::{error::Error, fmt};', '', '#[derive(Debug)]', 'struct Layer(u32, Option<Box<Layer>>);', 'impl fmt::Display for Layer {', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "layer {}", self.0) }', '}', 'impl Error for Layer {', "    fn source(&self) -> Option<&(dyn Error + 'static)> { self.1.as_deref().map(|l| l as _) }", '}', 'fn main() {', '    let e = Layer(1, Some(Box::new(Layer(2, Some(Box::new(Layer(3, None)))))));', '    let mut names = vec![];', '    let mut cur: Option<&dyn Error> = Some(&e);', '    while let Some(err) = cur { names.push(err.to_string()); cur = err.source(); }', '    println!("{}", names.join(" <- "));', '}'),
        ['The loop starts at the outermost layer and moves inwards.', 'join puts the separator between the three texts only.'],
      ),
    ],
  },

  // ------------------------------------------------------------ rust-patterns
  {
    concept: 'rust-patterns',
    lesson: {
      mentalModel:
        'A pattern takes data apart in match, let, if let, for and parameters: tuples, structs, enums, references and slices. `_` ignores one part, `..` ignores the rest, `x @ 1..=9` binds and tests, `|` means or, an `if` guard narrows an arm, and slice patterns like [first, .., last] or [head, rest @ ..] match the shape of a list. Matching through a reference binds references. Moving out of a borrow in a pattern is E0507, and a let pattern that can fail is E0005.',
      snippet: patternsSnippet,
      gotcha: 'A let pattern must always match: let Some(n) = maybe; is E0005; use let else, if let or match.',
    },
    questions: [
      po('a', 1, 'Patterns can take a tuple apart and test ranges. What does this program show?', main('let (a, (b, c)) = (1, (2, 3));', 'let n = 15;', 'let size = match n { 0..=9 => "small", 10..=99 => "medium", _ => "large" };', 'println!("{} {size}", a + b + c);'), ['The nested tuple binds a, b and c.', '15 is in the second range.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0005). On which line does it report the refutable pattern?', refutableFn),
        ['Line 2, the vector', 'Line 3, the let', 'Line 4, the println!', 'Line 1, main'],
        1,
        ['The right side may be None.', 'A let pattern must match every possible value.'],
        { checks: [rejects(refutableFn, 'E0005', 3)] },
      ),
      sa(
        'c',
        2,
        q('Which error code does rustc report for this program, where a pattern in `let` can fail to match? (Answer like E0000.)', refutableFn),
        ['E0005'],
        'text',
        ['The message says the pattern is refutable.', 'None is not covered.'],
        { checks: [rejects(refutableFn, 'E0005', 3)] },
      ),
      po('d', 2, 'Slice patterns match the shape of a list. What does this program show?', L('fn shape(v: &[i32]) -> String {', '    match v {', '        [] => String::from("none"),', '        [a, b] => format!("pair {}", a + b),', '        [first, .., last] => format!("{first}..{last}"),', '        [only] => format!("one {only}"),', '    }', '}', '', 'fn main() {', '    println!("{} {} {} {}", shape(&[]), shape(&[1, 2]), shape(&[4, 5, 6]), shape(&[9]));', '}'), ['The first arm that matches wins.', 'A single item reaches the last arm, because [first, .., last] needs two.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0507). Which one line should change so that it shows hi?',
        moveBad,
        [2, 3],
        { line: 2, text: '    match o.clone() {' },
        'hi',
        ['The value is only borrowed, so s cannot take it.', 'Either match on a copy that owns its String, or bind s by reference and copy the text.'],
        {},
      ),
      fb('f', 3, 'Fill the blank with a pattern that matches the digits 1 to 9 and binds the number to d.', L('fn main() {', '    let n = 7;', '    match n {', '        d @ ___ => println!("digit {d}"),', '        _ => println!("other"),', '    }', '}'), [['1..=9']], 'digit 7', ['A range that includes both ends.', 'It is written with two dots and an equals sign.']),
      multi(
        'g',
        3,
        'With `let v = Some(7);` which of these patterns match it? (Each is tried as `match v { PATTERN => "yes", _ => "no" }`.)',
        ['Some(1..=9)', 'Some(n) if n > 7', 'Some(7) | None', 'Some(0) | Some(8)', 'Some(_)'],
        [0, 2, 4],
        ['A guard that is false makes the arm fail.', 'An or-pattern matches if any alternative does.'],
        { checks: ['Some(1..=9)', 'Some(n) if n > 7', 'Some(7) | None', 'Some(0) | Some(8)', 'Some(_)'].map((p, i) => ({ code: patMatch(p), output: [0, 2, 4].includes(i) ? 'yes' : 'no' })) },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-collections
  {
    concept: 'rust-collections',
    lesson: {
      mentalModel:
        'Vec grows (with_capacity reserves room), and sort, dedup (only removes neighbouring repeats), retain, truncate and pop tidy it; VecDeque works at both ends. HashMap finds a value by key (keys need Eq + Hash) and *m.entry(k).or_insert(0) += 1 is the counting idiom. BTreeMap and BTreeSet keep keys sorted, while HashMap and HashSet iterate in an unspecified order that changes between runs, so never print one directly. A reference into a collection borrows all of it: changing the collection while it is used is E0502.',
      snippet: collectionsSnippet2,
      gotcha: 'Holding m.get(..) while inserting is E0502; copy the value out or finish with the reference first.',
    },
    questions: [
      po('a', 1, 'dedup removes repeats that sit next to each other. What does this program show?', main('let mut v = vec![4, 4, 2, 4, 2, 2];', 'v.dedup();', 'println!("{:?}", v);', 'v.sort();', 'v.dedup();', 'println!("{:?}", v);'), ['Only neighbours count as repeats the first time.', 'Sorting puts equal values side by side.']),
      mcq(
        'b',
        2,
        q('A reference into the vector is still used after the vector changes. On which line does rustc report the error?', vecBorrow),
        ['Line 2, where the vector is made', 'Line 3, where first borrows the item', 'Line 5, where first is shown', 'Line 4, where push is called'],
        3,
        ['push needs a mutable borrow while a shared one is alive.', 'The error is where the conflicting borrow is requested.'],
        { checks: [rejects(vecBorrow, 'E0502', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a reference into the map is used after the map was changed. Which error code does it report? (Answer like E0000.)', mapBorrow),
        ['E0502'],
        'text',
        ['remove needs &mut while pens holds a shared borrow.', 'The same code as for a Vec.'],
        { checks: [rejects(mapBorrow, 'E0502', 7)] },
      ),
      po('d', 2, 'The entry idiom counts. What does this program show?', L('use std::collections::BTreeMap;', '', 'fn main() {', '    let mut m = BTreeMap::new();', '    for c in ["x", "y", "x", "z", "x", "y"] {', '        *m.entry(c).or_insert(0) += 1;', '    }', '    println!("{:?}", m);', '}'), ['The keys appear in sorted order.', 'Count how often each letter occurs.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0502). Which one line should change so that it shows 1 and then the length 4?',
        L('fn main() {', '    let mut v = vec![1, 2, 3];', '    let first = &v[0];', '    v.push(4);', '    println!("{first} {}", v.len());', '}'),
        [3],
        { line: 3, text: '    let first = v[0];' },
        '1 4',
        ['An integer is Copy: take the value instead of a reference.', 'The fix is where first is made.'],
      ),
      fb('f', 3, 'Fill the blank with the method that inserts 0 when the key is missing and gives access to the value.', L('use std::collections::HashMap;', '', 'fn main() {', '    let mut m = HashMap::new();', '    *m.entry("k").___(0) += 1;', '    *m.entry("k").___(0) += 1;', '    println!("{}", m["k"]);', '}'), [['or_insert'], ['or_insert']], '2', ['The entry knows whether the key was there.', 'The method name says "or insert".']),
      multi(
        'g',
        3,
        'With `let mut v = vec![5, 7, 7, 9];` which of these expressions show 2 when printed with {}?',
        ['v.len() - 2', '{ v.dedup(); v.len() }', '{ v.retain(|n| *n > 5); v.len() }', '{ v.truncate(2); v.len() }', '{ v.pop(); v.pop(); v.len() }'],
        [0, 3, 4],
        ['Work out the vector after each call, in order.', 'dedup removes only the neighbouring repeat.'],
        { checks: ['v.len() - 2', '{ v.dedup(); v.len() }', '{ v.retain(|n| *n > 5); v.len() }', '{ v.truncate(2); v.len() }', '{ v.pop(); v.pop(); v.len() }'].map((e, i) => ({ code: vecExpr(e), output: ['2', '3', '3', '2', '2'][i] })) },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-strings
  {
    concept: 'rust-strings',
    lesson: {
      mentalModel:
        'A String grows with push_str and push; format!, join, + (with a String on the left), replace and to_uppercase build new text. Strings are UTF-8: len() is bytes, chars() are characters, char_indices() gives each character with its byte position, and find returns a byte index. split, trim and parse are the everyday tools. A function that only reads text takes &str: &String converts to it for free but not to String (E0308), and &str + &str is E0369.',
      snippet: stringsSnippet,
      gotcha: '"a" + "b" is E0369: the left side of + must be a String; use format! or String::from(a) + b.',
    },
    questions: [
      po('a', 1, 'Strings are built from pieces. What does this program show?', main('let mut s = String::from("ab");', 's.push_str("cd");', "s.push('e');", 'let t = format!("{s}-{}", s.len());', 'println!("{t}");'), ['push_str and push add to the end.', 'len() counts the bytes of s at that moment.']),
      mcq(
        'b',
        2,
        q('Two &str values are added together. On which line does rustc report the error?', addBad),
        ['Line 4', 'Line 2', 'Line 3', 'Line 5'],
        0,
        ['The error is where two &str values are added.', 'The variables themselves are fine.'],
        { checks: [rejects(addBad, 'E0369', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because + cannot add two &str values. Which error code does it report? (Answer like E0000.)', addBad),
        ['E0369'],
        'text',
        ['The message says a binary operation cannot be applied.', 'It is not E0308.'],
        { checks: [rejects(addBad, 'E0369', 4)] },
      ),
      po('d', 2, 'char_indices shows where each character starts. What does this program show?', main('let s = "añb";', 'for (i, c) in s.char_indices() {', '    print!("{i}{c} ");', '}', 'println!("{}", s.len());'), ['ñ takes two bytes.', 'Each position is where that character starts.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows ADA ada?',
        shoutBad,
        [1, 7],
        { line: 7, text: '    let loud = shout(name.clone());' },
        'ADA ada',
        ['shout takes an owned String.', 'name is still needed on the next line, so hand over a copy.'],
      ),
      fb('f', 3, 'Fill the blank with the method that swaps every a for o.', L('fn main() {', '    let s = String::from("banana");', '    println!("{}", s.___("a", "o"));', '}'), [['replace']], 'bonono', ['It returns a new String.', 'Its name says what it does.']),
      multi(
        'g',
        3,
        'Which of these expressions give exactly HELLO when printed with {}?',
        ['"hello".to_uppercase()', '"Hello".to_uppercase()', '"hello".to_lowercase()', '"hello".trim()', '"hello".to_uppercase().trim()'],
        [0, 1, 4],
        ['trim only removes spaces and newlines at the ends.', 'One of them goes the wrong way.'],
        { checks: ['"hello".to_uppercase()', '"Hello".to_uppercase()', '"hello".to_lowercase()', '"hello".trim()', '"hello".to_uppercase().trim()'].map((e, i) => ({ code: main(`println!("{}", ${e});`), output: i === 2 || i === 3 ? 'hello' : 'HELLO' })) },
      ),
    ],
  },
];

function edNoFromCheck() {
  return L('#[derive(Debug)]', 'struct MyErr;', '', 'fn run() -> Result<i32, MyErr> {', '    let n = "8".parse::<i32>()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{:?}", run());', '}');
}
