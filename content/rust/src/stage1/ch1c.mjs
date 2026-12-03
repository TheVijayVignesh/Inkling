// Rust Chapter 1 · Ownership and borrowing: checks for rust-lifetimes, rust-lifetimes-deep. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { lifetimesSnippet, deepSnippet } from '../steps/ch1c.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// lifetimes
const innerRef = L('fn main() {', '    let outer: &String;', '    {', '        let inner = String::from("temp");', '        outer = &inner;', '    }', '    println!("{outer}");', '}');
const pickBad = L('fn pick(a: &str, b: &str) -> &str {', '    if a.len() > b.len() { a } else { b }', '}', '', 'fn main() {', '    println!("{}", pick("ab", "c"));', '}');
const fnProg = (def, call) => L(def, '', 'fn main() {', `    println!("{}", ${call});`, '}');
// lifetimes-deep
const fmtTrim = L('fn main() {', '    let word: &str = String::from(" ab ").trim();', '    println!("{word}");', '}');
const ownerTemp = L('fn main() {', '    let owner = String::from("Ada").as_str();', '    println!("hello {owner}");', '}');
const staticProg = (body) => L("fn need<T: 'static>(_t: T) {}", '', 'fn main() {', ...body.map((l) => '    ' + l), '}');

export default [
  // ------------------------------------------------------------ rust-lifetimes
  {
    concept: 'rust-lifetimes',
    lesson: {
      mentalModel:
        "A lifetime is the stretch of the program during which a reference is valid, and the borrow checker rejects any reference that could outlive its owner (E0597 \"does not live long enough\"). A function that returns a reference must say which input it borrows from: `fn longer<'a>(a: &'a str, b: &'a str) -> &'a str` means the result is valid while both inputs are. Annotations describe relationships and never extend a lifetime. Elision fills them in for one input or for &self. Returning a reference to a local is E0515.",
      snippet: lifetimesSnippet,
      gotcha: "Returning a reference to a value created inside the function is E0515; `'a` cannot make a local live longer.",
    },
    questions: [
      po('a', 1, 'longer returns the longer input, and the first one when they are equal. What does this program show?', L("fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {", '    if a.len() >= b.len() { a } else { b }', '}', '', 'fn main() {', '    println!("{} {}", longer("hi", "hello"), longer("abc", "xyz"));', '}'), ['Compare the lengths of each pair.', 'On a tie the first argument is returned.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0597). On which line does it report the borrow that does not live long enough?', innerRef),
        ['Line 2, where outer is declared', 'Line 4, where inner is created', 'Line 5, where the reference is made', 'Line 7, where outer is used'],
        2,
        ['The error is reported where the reference to the short-lived value is created.', 'The later use is a note, not the main message.'],
        { checks: [rejects(innerRef, 'E0597', 5)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this function because it cannot tell which input the result borrows from. Which error code does it report? (Answer like E0000.)', pickBad),
        ['E0106'],
        'text',
        ['The message asks for a lifetime specifier.', 'There are two reference inputs and one reference output.'],
        { checks: [rejects(pickBad, 'E0106', 1)] },
      ),
      po('d', 2, 'With one reference input, elision ties the output to it. What does this program show?', L('fn skip_two(s: &str) -> &str {', '    &s[2..]', '}', '', 'fn main() {', '    let word = String::from("rustacean");', '    println!("{}", skip_two(&word));', '}'), ['No lifetime is written, yet the output borrows from s.', 'The slice starts at byte 2.']),
      fix(
        'e',
        3,
        'rustc rejects this function (E0106). Which one line should change so that the program shows ab?',
        pickBad,
        [1, 2],
        { line: 1, text: "fn pick<'a>(a: &'a str, b: &'a str) -> &'a str {" },
        'ab',
        ['Name a lifetime and use it on both inputs and the output.', 'The fix is in the signature only.'],
      ),
      fb('f', 3, 'Fill the blank so that the result is tied to the first argument only.', L("fn first<'a>(x: &'a str, _y: &str) -> &___ str {", '    x', '}', '', 'fn main() {', '    println!("{}", first("one", "two"));', '}'), [["'a"]], 'one', ['The output borrows from x, which has the lifetime named in the angle brackets.', 'An apostrophe and a letter.']),
      multi(
        'g',
        3,
        'Which of these functions compile as written? (Each is called from main with string literals.)',
        ['fn f(s: &str) -> &str { s }', 'fn f(a: &str, b: &str) -> &str { a }', "fn f<'a>(a: &'a str, _b: &str) -> &'a str { a }", 'fn f() -> &str { "hi" }', 'fn f(s: &str, n: usize) -> &str { &s[..n] }'],
        [0, 2, 4],
        ['Count the reference inputs: elision needs exactly one, or &self.', 'A function with no reference input has nothing to borrow from.'],
        {
          checks: [
            { code: fnProg('fn f(s: &str) -> &str { s }', 'f("abc")'), output: 'abc' },
            rejects(fnProg('fn f(a: &str, b: &str) -> &str { a }', 'f("a", "b")'), 'E0106', 1),
            { code: fnProg("fn f<'a>(a: &'a str, _b: &str) -> &'a str { a }", 'f("a", "b")'), output: 'a' },
            rejects(fnProg('fn f() -> &str { "hi" }', 'f()'), 'E0106', 1),
            { code: fnProg('fn f(s: &str, n: usize) -> &str { &s[..n] }', 'f("abcd", 2)'), output: 'ab' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-lifetimes-deep
  {
    concept: 'rust-lifetimes-deep',
    lesson: {
      mentalModel:
        "A struct that holds a reference declares a lifetime, `struct Excerpt<'a> { part: &'a str }`, repeats it in `impl<'a> Excerpt<'a>`, and cannot outlive what it borrows. 'static means valid for the whole program: string literals are &'static str, and a bound T: 'static means T holds no short-lived borrows (an owned String qualifies). Passing a &mut to a function reborrows it, so the original can be used again, and two-phase borrows let v.push(v.len()) compile. A temporary lives to the end of its statement (E0716); a &mut kept across loop rounds is a second borrow (E0499).",
      snippet: deepSnippet,
      gotcha: 'Calling as_str() on a temporary String and keeping the result is E0716: bind the String to a variable first.',
    },
    questions: [
      po('a', 1, "A struct can hold a view of text it does not own. What does this program show?", L("struct Tag<'a> {", "    text: &'a str,", '}', '', 'fn main() {', '    let line = String::from("id: 42");', '    let t = Tag { text: &line[4..] };', '    println!("[{}]", t.text);', '}'), ['The view starts at byte 4 of the String.', 'Count the characters before the 42, including the space.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0716). On which line does it report the temporary value dropped while borrowed?', fmtTrim),
        ['Line 1', 'Line 2', 'Line 3', 'Line 4'],
        1,
        ['The String made by String::from has no name.', 'The error is where the temporary is created and borrowed.'],
        { checks: [rejects(fmtTrim, 'E0716', 2)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a String that was never named is borrowed past its statement. Which error code does it report? (Answer like E0000.)', ownerTemp),
        ['E0716'],
        'text',
        ['The message says a temporary value was dropped while borrowed.', 'It is not E0597: the String is not a named variable.'],
        { checks: [rejects(ownerTemp, 'E0716', 2)] },
      ),
      po('d', 2, 'Each push reads the length first. What does this program show?', main('let mut v = vec![0];', 'v.push(v.len());', 'v.push(v.len());', 'println!("{:?}", v);'), ['The argument v.len() is worked out before the push happens.', 'The length grows after each push.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0716). Which one line should change so that it shows hello Ada?',
        ownerTemp,
        [2, 3],
        { line: 2, text: '    let owner = "Ada";' },
        'hello Ada',
        ['The value that is borrowed must have a longer life than the statement.', 'A string literal lives for the whole program.'],
      ),
      fb('f', 3, 'Fill the blank with the lifetime that makes the impl block match the struct.', L("struct Holder<'a> {", "    item: &'a str,", '}', '', "impl<___> Holder<'a> {", '    fn get(&self) -> &str {', '        self.item', '    }', '}', '', 'fn main() {', '    let h = Holder { item: "x" };', '    println!("{}", h.get());', '}'), [["'a"]], 'x', ['The impl block declares the lifetime name that the struct then uses.', 'The same name as in the struct.']),
      multi(
        'g',
        3,
        "With `fn need<T: 'static>(_t: T) {}` which of these snippets compile (each inside fn main)?",
        ['need(String::from("a"));', 'let n = String::from("x"); need(&n);', 'let s: &\'static str = "hi"; need(s);', 'let x = 5; need(&x);', 'need(5);'],
        [0, 2, 4],
        ["'static asks that the value contains no short-lived borrow.", 'A reference to a local variable is short-lived.'],
        {
          checks: [
            { code: staticProg(['need(String::from("a"));', 'println!("ok");']), output: 'ok' },
            rejects(staticProg(['let n = String::from("x");', 'need(&n);', 'println!("{n}");']), 'E0597', 5),
            { code: staticProg(["let s: &'static str = \"hi\";", 'need(s);', 'println!("{s}");']), output: 'hi' },
            rejects(staticProg(['let x = 5;', 'need(&x);', 'println!("{x}");']), 'E0597', 5),
            { code: staticProg(['need(5);', 'println!("ok");']), output: 'ok' },
          ],
        },
      ),
      po('h', 3, 'Passing r to bump reborrows it, so r survives. What does this program show?', L('fn bump(n: &mut i32) {', '    *n += 1;', '}', '', 'fn main() {', '    let mut x = 0;', '    let r = &mut x;', '    bump(r);', '    bump(r);', '    *r += 10;', '    println!("{x}");', '}'), ['Each call adds 1.', 'r is still usable after the calls.']),
    ],
  },
];
