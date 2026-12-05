// Rust Chapter 1 · Ownership and borrowing (2/2, continued): rust-lifetimes, rust-lifetimes-deep. Facts follow the Rust Book ch. 10.3,
// the Reference (lifetime elision), the Rustonomicon (lifetimes) and the error index (E0106, E0597, E0515, E0716, E0499).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-lifetimes': [
    book('ch10-03-lifetime-syntax.html', 'Validating references with lifetimes'),
    reference('lifetime-elision.html', 'Lifetime elision'),
    errorCode('E0106', 'missing lifetime specifier'),
    errorCode('E0597', 'borrowed value does not live long enough'),
  ],
  'rust-lifetimes-deep': [
    book('ch10-03-lifetime-syntax.html', 'Lifetime annotations in struct definitions'),
    reference('lifetime-elision.html', 'Lifetime elision and the static lifetime'),
    errorCode('E0716', 'temporary value dropped while borrowed'),
    errorCode('E0499', 'two mutable borrows'),
  ],
};

// ---------------------------------------------------------------- rust-lifetimes
export const lifetimesSnippet = L(
  "fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {",
  '    if a.len() >= b.len() { a } else { b }',
  '}',
  '',
  'fn main() {',
  '    let one = String::from("rust");',
  '    let result;',
  '    {',
  '        let two = String::from("cargo");',
  '        result = longer(&one, &two);',
  '        println!("{result}");',
  '    }',
  '}',
);
const ltMissing = L('fn longest(a: &str, b: &str) -> &str {', '    if a.len() >= b.len() { a } else { b }', '}', '', 'fn main() {', '    println!("{}", longest("a", "bb"));', '}');
const ltShort = L(
  "fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {",
  '    if a.len() >= b.len() { a } else { b }',
  '}',
  '',
  'fn main() {',
  '    let one = String::from("rust");',
  '    let result;',
  '    {',
  '        let two = String::from("cargo");',
  '        result = longer(&one, &two);',
  '    }',
  '    println!("{result}");',
  '}',
);
const ltLocal = L("fn make<'a>(a: &'a str) -> &'a str {", '    let s = String::from(a);', '    &s', '}', '', 'fn main() {', '    println!("{}", make("hi"));', '}');

// ---------------------------------------------------------------- rust-lifetimes-deep
export const deepSnippet = L(
  "struct Excerpt<'a> {",
  "    part: &'a str,",
  '}',
  '',
  "impl<'a> Excerpt<'a> {",
  '    fn show(&self) -> &str {',
  '        self.part',
  '    }',
  '}',
  '',
  'fn main() {',
  '    let novel = String::from("Call me Ishmael.");',
  '    let e = Excerpt { part: &novel[..4] };',
  '    println!("{}", e.show());',
  '}',
);
const deepTemp = L('fn main() {', '    let s: &str = String::from("hi").as_str();', '    println!("{s}");', '}');
const deepLoop = L('fn main() {', '    let mut v = vec![1];', '    let mut refs = Vec::new();', '    for _ in 0..2 {', '        refs.push(&mut v);', '    }', '    println!("{}", refs.len());', '}');

export default {
  // ------------------------------------------------------------ rust-lifetimes
  'rust-lifetimes': [
    guess(
      'A guess first. A reference r is made inside an inner block and used after it. What happens when this is built?',
      L('fn main() {', '    let r;', '    {', '        let x = 5;', '        r = &x;', '    }', '    println!("{r}");', '}'),
      ['It shows 5', 'It shows 0', 'rustc rejects it: x does not live long enough (E0597)', 'It compiles and panics'],
      2,
      'x is dropped at the closing brace of the inner block, but r still points at it and is used afterwards. That would be a dangling reference: Rust does not allow one to exist. rustc reports E0597 on line 5, where the borrow is made.',
      undefined,
      { error: { code: 'E0597', line: 5 } },
    ),
    explainCE(
      'Why a function needs lifetime help',
      'Every reference has a lifetime: the stretch of the program during which it is valid. Usually rustc works it out. But for a function that returns a reference, rustc must know which input the result borrows from, so the caller can check it. With two reference inputs and one reference output, it cannot guess, and says E0106, "missing lifetime specifier", and shows the signature with the fix.',
      ltMissing,
      { code: 'E0106', line: 1 },
    ),
    explain(
      'Lifetime parameters connect inputs to the output',
      "`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str` declares a lifetime name `'a` (an apostrophe and a lowercase name) and uses it to say: the result is valid for as long as both inputs are. A lifetime annotation never makes anything live longer; it only describes a relationship that the borrow checker then enforces at every call. In the usual case, `'a` ends up being the shorter of the two inputs' lifetimes.",
      L("fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {", '    if a.len() >= b.len() { a } else { b }', '}', '', 'fn main() {', '    println!("{}", longer("rust", "cargo"));', '}'),
      'cargo',
    ),
    explainCE(
      'The shorter lifetime wins',
      "The result of `longer(&one, &two)` may be either input, so it is only valid while both are. `two` lives only inside the inner block, so using `result` after the block is E0597: `two` does not live long enough. The message labels where the borrow starts, where the owner is dropped, and where the borrow is used later. Read those three labels and the fix is usually clear: use the result earlier, or move the owner outward.",
      ltShort,
      { code: 'E0597', line: 10 },
    ),
    explain(
      'Elision: the cases rustc fills in',
      'You do not write lifetimes in most functions, because of three elision rules. Each reference parameter gets its own lifetime; if there is exactly one input lifetime it is given to every reference in the output; and if one input is `&self` or `&mut self`, its lifetime is given to the outputs. `fn tail(s: &str) -> &str` has one input, so the output borrows from it. Only when none of the rules decides, as with two inputs, do you write it yourself.',
      L('fn tail(s: &str) -> &str {', '    &s[1..]', '}', '', 'fn main() {', '    println!("{}", tail("rust"));', '}'),
      'ust',
    ),
    watch(
      'Follow the snippet. `longer<\'a>` returns whichever input is longer; both live in main, one in the outer scope and one in the inner block. The call and the use of `result` are both inside the inner block, where both Strings are alive, so the borrow checker agrees. "cargo" (5 bytes) beats "rust" (4). If result were used after the closing brace, `two` would be gone: the previous page\'s error.',
      'cargo',
    ),
    gotcha(
      "A function cannot return a reference to something it created: the local String is dropped when the function ends, so the reference would dangle. Writing `'a` does not help, because the annotation cannot lengthen the life of `s`. rustc says E0515, \"cannot return reference to local variable `s`\". Return the owned `String` instead.",
      ltLocal,
      undefined,
      { code: 'E0515', line: 3 },
    ),
    recap(
      'A lifetime is how long a reference is valid; the borrow checker rejects a reference that could outlive its owner (E0597).',
      "A function returning a reference needs `<'a>` when the output could borrow from more than one input (E0106 otherwise).",
      "Annotations describe relationships; they never extend how long anything lives. The shorter input wins.",
      'Elision covers the common cases (one input, or &self); never return a reference to a local (E0515).',
    ),
  ],

  // ------------------------------------------------------------ rust-lifetimes-deep
  'rust-lifetimes-deep': [
    guess(
      'A guess first. `v.push(v.len())` uses v twice in one statement. What happens when this is built and run?',
      L('fn main() {', '    let mut v = vec![1];', '    v.push(v.len());', '    println!("{:?}", v);', '}'),
      ['rustc rejects line 3 (E0502)', 'It shows [1, 1]', 'It shows [1, 2]', 'It panics'],
      1,
      'This compiles. The push takes `&mut v` in two phases: first it reserves the borrow, so `v.len()` (a shared read) may still run, and only then does it activate the mutable borrow. The length is 1 when it is read, so the vector is [1, 1]. This is called a two-phase borrow.',
      '[1, 1]',
    ),
    explain(
      'A struct that holds a reference',
      "A struct may hold a reference, but it must say how long the reference is valid: `struct Config<'a> { name: &'a str }` declares the lifetime on the struct, and the struct value cannot outlive what it borrows. Methods then repeat it: `impl<'a> Config<'a> { ... }`. Owned fields (String) need none, which is why many structs own their data and avoid lifetimes altogether.",
      L("struct Config<'a> {", "    name: &'a str,", '    retries: u32,', '}', '', 'fn main() {', '    let owned = String::from("db");', '    let c = Config { name: &owned, retries: 3 };', '    println!("{} {}", c.name, c.retries);', '}'),
      'db 3',
    ),
    explain(
      "'static: the whole program",
      "The lifetime `'static` means valid for the entire run. String literals have type `&'static str`: their text is stored in the program itself. Watch for the bound `T: 'static`, used by threads and boxed trait objects: it does not mean the value lives forever, only that it contains no borrowed references that could end sooner. An owned String satisfies it; a `&local` does not. (Generic functions are explained in Chapter 3.)",
      L("fn needs_static<T: 'static>(t: T) -> T {", '    t', '}', '', 'fn main() {', "    let lit: &'static str = \"literal\";", '    let owned = needs_static(String::from("owned"));', '    println!("{lit} {owned}");', '}'),
      'literal owned',
    ),
    explain(
      'Reborrowing: lending what you were lent',
      'When you pass a `&mut` reference to a function, Rust does not move it: it makes a short, temporary `&mut *r` (a reborrow) for the call, so r is usable again afterwards. This is why calling `bump(r)` twice works, even though `&mut` is not Copy. You can write the reborrow yourself, `&mut *r`, to make it explicit or to hand out a shorter loan.',
      L('fn bump(n: &mut i32) {', '    *n += 1;', '}', '', 'fn main() {', '    let mut x = 1;', '    let r = &mut x;', '    bump(r);', '    bump(&mut *r);', '    println!("{x}");', '}'),
      '3',
    ),
    explainCE(
      'Temporaries die at the end of the statement',
      'A value that is never given a name, like the String made by `String::from("hi")` here, is a temporary, and it is dropped at the end of the statement that created it. `as_str()` borrows from it, so `s` would point at freed memory: E0716, "temporary value dropped while borrowed", with a `help` line saying to bind the String to a variable first. (Edition 2024 shortened the lifetime of temporaries at the end of a block\'s last expression; this case was always an error.)',
      deepTemp,
      { code: 'E0716', line: 2 },
    ),
    watch(
      'Follow the snippet. `novel` owns the text. `&novel[..4]` is a view of its first four bytes, "Call", and the Excerpt holds that view: the lifetime `\'a` in the struct is that of the borrow of `novel`. `show(&self)` returns `&str` with the lifetime of `&self` (the elision rule for methods). e must not outlive novel, and here both end at the closing brace.',
      'Call',
    ),
    gotcha(
      'A `&mut` kept in a collection is still a live mutable borrow. Pushing `&mut v` on every round of the loop gives a second mutable borrow of v while the first is still stored in `refs`, which is used on line 7. rustc points at "mutable borrow starts here in previous iteration of loop": E0499. Keep one `&mut` at a time, or index into the vector instead.',
      deepLoop,
      undefined,
      { code: 'E0499', line: 5 },
    ),
    recap(
      "A struct holding a reference needs a lifetime parameter, `struct S<'a>`, repeated in `impl<'a> S<'a>`, and cannot outlive what it borrows.",
      "'static means the whole program: literals are &'static str; T: 'static means no short borrows inside T.",
      'Passing &mut to a function reborrows it, so you can use it again; two-phase borrows allow v.push(v.len()).',
      'A temporary dies at the end of its statement (E0716); a &mut stored in a loop is a second borrow (E0499).',
    ),
  ],
};
