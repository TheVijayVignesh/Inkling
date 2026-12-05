// Rust Chapter 6 · Real programs: rust-modules-cargo, rust-testing, rust-compiler-errors. Facts follow the Rust Book ch. 7, 11 and 14, the Cargo
// Book, the Reference (attributes, lint attributes), the Clippy lint list and the error index (E0603, E0432, E0433, E0425, E0308, E0382).
// The build is offline, so Cargo.toml, dependencies, features and workspaces are explained as reading; modules are shown inline in one file
// (the same rules apply to files: `mod shapes;` loads src/shapes.rs). Tests run in test mode (rustc --test, --test-threads=1).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-modules-cargo': [book('ch07-00-managing-growing-projects-with-packages-crates-and-modules.html', 'Packages, crates and modules'), { title: 'The Cargo Book', url: 'https://doc.rust-lang.org/cargo/' }, errorCode('E0603', 'private item'), errorCode('E0432', 'unresolved import')],
  'rust-testing': [book('ch11-00-testing.html', 'Writing automated tests'), book('ch11-03-test-organization.html', 'Test organization'), std('std/macro.assert_eq.html', 'assert_eq!')],
  'rust-compiler-errors': [{ title: 'The rustc book: lints', url: 'https://doc.rust-lang.org/rustc/lints/index.html' }, { title: 'Clippy lint list', url: 'https://rust-lang.github.io/rust-clippy/master/index.html' }, errorCode('E0425', 'unresolved name'), reference('attributes/diagnostics.html', 'Diagnostic attributes (allow, expect)')],
};

// ---------------------------------------------------------------- rust-modules-cargo
export const modulesSnippet = L(
  'mod shapes {',
  '    pub struct Circle { pub r: f64, id: u32 }',
  '    impl Circle {',
  '        pub fn new(r: f64) -> Circle { Circle { r, id: next_id() } }',
  '        pub fn id(&self) -> u32 { self.id }',
  '    }',
  '    fn next_id() -> u32 { 7 }',
  '    pub mod util {',
  '        pub fn double(x: f64) -> f64 { super::helper(x) * 2.0 }',
  '    }',
  '    fn helper(x: f64) -> f64 { x }',
  '}',
  'use shapes::{util::double, Circle};',
  'fn main() {',
  '    let c = Circle::new(1.5);',
  '    println!("{} {} {}", c.r, c.id(), double(c.r));',
  '}',
);
const mdPrivate = L('mod a {', '    fn secret() -> i32 { 1 }', '    pub fn open() -> i32 { 2 }', '}', 'fn main() {', '    println!("{}", a::open() + a::secret());', '}');
const mdUse = L('mod shapes {', '    pub struct Circle { pub r: f64 }', '}', 'use shapes::Cirle;', 'fn main() {', '    let _c = shapes::Circle { r: 1.0 };', '}');
const mdPath = L('mod shapes {', '    pub fn area() -> i32 { 4 }', '}', 'fn main() {', '    println!("{}", shape::area());', '}');

// ---------------------------------------------------------------- rust-testing
export const testingSnippet = L(
  'pub fn clamp(n: i32, lo: i32, hi: i32) -> i32 { n.max(lo).min(hi) }',
  'pub fn parse(s: &str) -> Result<i32, String> { s.trim().parse().map_err(|_| format!("bad: {s}")) }',
  '',
  '#[cfg(test)]',
  'mod tests {',
  '    use super::*;',
  '',
  '    #[test]',
  '    fn clamps() { assert_eq!(clamp(15, 0, 10), 10); assert_ne!(clamp(5, 0, 10), 0); }',
  '',
  '    #[test]',
  '    fn parses() -> Result<(), String> { assert_eq!(parse(" 4 ")?, 4); Ok(()) }',
  '',
  '    #[test]',
  '    #[should_panic(expected = "bad")]',
  '    fn rejects() { parse("x").unwrap(); }',
  '}',
  'fn main() {}',
);
const teFail = L('pub fn double(n: i32) -> i32 { n * 2 }', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[test]', '    fn doubles() {', '        assert_eq!(double(2), 5, "doubling");', '    }', '}', 'fn main() {}');
const teNoImport = L('fn double(n: i32) -> i32 { n * 2 }', '', 'mod tests {', '    fn doubles() {', '        assert_eq!(double(2), 4);', '    }', '}', 'fn main() {}');

// ---------------------------------------------------------------- rust-compiler-errors
export const errorsSnippet = L(
  'fn total(v: &[i32]) -> i32 {',
  '    let mut sum = 0;',
  '    for i in 0..v.len() {',
  '        sum += v[i];',
  '    }',
  '    sum',
  '}',
  '',
  'fn main() {',
  '    println!("{}", total(&[1, 2, 3]));',
  '}',
);
const ceTypo = L('fn main() {', '    let total = 5;', '    let a = totl + 1;', '    let b = totl * 2;', '    println!("{a} {b}");', '}');
const ceExpect = L('#[expect(unused_variables)]', 'fn main() {', '    let x = 1;', '    println!("{x}");', '}');

export default {
  // ------------------------------------------------------------ rust-modules-cargo
  'rust-modules-cargo': [
    guess(
      'A guess first. A module has a private function and a public one. What happens when this is built?',
      mdPrivate,
      ['It shows 3', 'rustc rejects line 6: `secret` is private (E0603)', 'It shows 2', 'It panics'],
      1,
      'Items in a module are private by default: only the module itself and its children can use them. `pub` opens an item to the parent. Calling `a::secret()` from outside is rejected at compile time with E0603, "function `secret` is private".',
      undefined,
      { error: { code: 'E0603', line: 6 } },
    ),
    explain(
      'mod, pub and use',
      'A module groups items and sets who can see them. `mod shapes { ... }` declares one (in a file layout, `mod shapes;` loads `src/shapes.rs` or `src/shapes/mod.rs`). Everything is private to its module unless marked `pub`; `pub(crate)` means visible anywhere in the crate. Paths name an item: `shapes::util::double`, starting from `crate::` (the crate root), `self::` (this module) or `super::` (the parent). `use` brings a path into scope so you can write the short name.',
      modulesSnippet,
      '1.5 7 3',
    ),
    explain(
      'Crates, Cargo.toml and re-exports',
      'A crate is one compilation unit: a binary (`src/main.rs`) or a library (`src/lib.rs`); a package can have both. `Cargo.toml` names the package and lists `[dependencies]`; `cargo build`, `cargo run`, `cargo test` and `cargo check` (type-check only, fast) drive it. A library should present a tidy surface: `pub use` re-exports an item at a shorter path, so users write `shapes::Circle` while the item lives deeper. Reading only here: the lessons build offline, so there are no outside crates to download.',
      L('mod shapes {', '    mod circle {', '        pub struct Circle { pub r: f64 }', '    }', '    pub use self::circle::Circle;', '}', '', 'fn main() {', '    let c = shapes::Circle { r: 2.0 };', '    println!("{}", c.r);', '}'),
      '2',
    ),
    explain(
      'Dependencies, features, workspaces, semver',
      'Reading material, as the course builds offline. In `Cargo.toml`, `serde = "1.0"` requests any compatible 1.x version: Cargo follows semantic versioning, where 1.0 to 1.9 may add features but not break the API, and a new major number may break it. `Cargo.lock` records the exact versions (commit it for binaries). Optional pieces of a crate are switched on by features (`serde = { version = "1", features = ["derive"] }`). A workspace holds several crates that share one lock file and build directory: a root manifest lists `members = ["core", "cli"]`, and crates refer to each other by `path`.',
    ),
    explainCE(
      'Unresolved imports and paths',
      'A `use` that names something that does not exist stops the build: E0432, "unresolved import `shapes::Cirle`" (here a typo for Circle; rustc even suggests the right name). A path inside code that starts from a module that does not exist is E0433, "failed to resolve: use of undeclared crate or module". Read the message for the name that failed, then check spelling, `pub`, and where the module was declared.',
      mdUse,
      { code: 'E0432', line: 4 },
    ),
    watch(
      'Follow the snippet. `Circle::new` is public, and it can call the private `next_id` because both are inside the module `shapes`. The field `r` is `pub`, so main reads `c.r`, but `id` is private, so main goes through the public method `id()`. `double` lives in the child module `util`, and reaches the parent\'s private `helper` with `super::`, which is allowed because a child may use its ancestors\' private items.',
      '1.5 7 3',
    ),
    gotcha(
      'A path must start somewhere that exists. `shape::area()` names a module `shape` that was never declared (the module is `shapes`): E0433, "failed to resolve: use of undeclared crate or module `shape`". It looks like E0432 but is for a path used in code, not in a `use` line.',
      mdPath,
      undefined,
      { code: 'E0433', line: 5 },
    ),
    recap(
      'mod groups items; everything is private to its module unless pub (E0603); child modules may use their ancestors\' private items.',
      'Paths start at crate::, self:: or super::; use brings a name into scope; pub use re-exports.',
      'A crate is a binary (main.rs) or a library (lib.rs); Cargo.toml lists dependencies, features and workspaces, with semver rules.',
      'A bad import is E0432; a bad path in code is E0433.',
    ),
  ],

  // ------------------------------------------------------------ rust-testing
  'rust-testing': [
    guess(
      'A guess first. A test asserts that doubling 2 gives 5. What does `cargo test` report?',
      teFail,
      ['It passes', 'It reports one failed test, with the left and right values', 'rustc rejects the file', 'It reports no tests'],
      1,
      'The test runs, the assertion is false, and the test fails: the harness shows `left: 4` and `right: 5` (and your message) and the summary says 1 failed. A failed test is a panic inside the test: the other tests still run.',
      undefined,
      { mode: 'test', exit: 101, contains: 'left: 4' },
    ),
    explain(
      '#[test], assert macros and cfg(test)',
      'A test is a function marked `#[test]` that passes unless it panics. `assert!(cond)`, `assert_eq!(a, b)` and `assert_ne!(a, b)` panic when they fail (and `assert_eq!` shows left and right); an optional last argument is a message. Tests live in a child module `#[cfg(test)] mod tests`, which is only compiled for `cargo test`; `use super::*;` brings the parent\'s items (even private ones) into scope. Tests run in parallel by default; this course runs them one at a time so the output is in order.',
      testingSnippet,
      { mode: 'test', contains: 'test result: ok. 3 passed', exit: 0 },
    ),
    explain(
      'Panics and Results as test outcomes',
      '`#[should_panic(expected = "text")]` passes only if the test panics and the panic message contains the text. A test may also return `Result<(), E>`: Ok passes, an Err fails (and lets you use `?`). `#[ignore]` skips a test unless asked for. `cargo test name` runs the tests whose name contains the text.',
      L('pub fn divide(a: i32, b: i32) -> Result<i32, String> {', '    if b == 0 { Err("zero".to_string()) } else { Ok(a / b) }', '}', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[test]', '    fn ok() -> Result<(), String> { assert_eq!(divide(8, 2)?, 4); Ok(()) }', '    #[test]', '    fn err_path() { assert!(divide(1, 0).is_err()); }', '    #[test]', '    #[ignore]', '    fn slow() { panic!("never runs by default"); }', '}', 'fn main() {}'),
      { mode: 'test', contains: '2 passed; 0 failed; 1 ignored', exit: 0 },
    ),
    explain(
      'Integration tests and doc tests (reading)',
      'Reading material; these need files. A directory `tests/` next to `src/` holds integration tests: each file is compiled as its own crate and can use only the library\'s public API, exactly as a user would, so it also checks that the public surface is complete. Code blocks in `///` doc comments are compiled and run as doc tests by `cargo test`, which keeps the documentation honest. Unit tests (`mod tests` in the same file) can see private items; integration tests cannot.',
    ),
    watch(
      'Follow the snippet. The functions above `mod tests` are the code under test. `clamps` asserts that 15 clamped into 0..10 gives 10 and that 5 is not 0. `parses` returns a Result, so it can use `?`: the string " 4 " is trimmed and parsed. `rejects` expects a panic whose message contains "bad": unwrapping the Err from `parse("x")` panics with it, so the test passes. All three pass.',
      { mode: 'test', contains: 'test result: ok. 3 passed', exit: 0 },
    ),
    gotcha(
      'A test module is a separate module, so it cannot see the parent\'s items by name. Without `use super::*;`, `double` is not in scope: E0425, "cannot find function `double` in this scope", and the help line suggests the import. This is the same privacy rule as any module: a child sees its ancestors\' private items only when it names them.',
      teNoImport,
      undefined,
      { code: 'E0425', line: 5 },
    ),
    recap(
      '#[test] marks a test; it passes unless it panics; assert!, assert_eq! (shows left and right) and assert_ne! check things.',
      '#[cfg(test)] mod tests with use super::*; #[should_panic(expected = ..)], Result-returning tests and #[ignore] shape the outcome.',
      'Unit tests can see private items; integration tests (tests/) and doc tests use the public API only.',
      'Read a failure from the transcript: test name, then left and right.',
    ),
  ],

  // ------------------------------------------------------------ rust-compiler-errors
  'rust-compiler-errors': [
    guess(
      'A guess first. One typo, used twice. How many errors does rustc report for this program?',
      ceTypo,
      ['One: it stops at the first', 'Two: one for each use of the unknown name', 'None: only a warning', 'Three: it also reports the final println'],
      1,
      'rustc keeps going after an error to show as many problems as it can, and the same unknown name, `totl`, fails at each place it appears (lines 3 and 4). That is a cascade: one mistake, several messages. Fix the first, rebuild, and the rest usually vanish.',
      undefined,
      { error: { code: 'E0425', line: 3 } },
    ),
    explain(
      'Clippy: lints beyond the compiler',
      'The compiler warns about code that is probably wrong; Clippy (`cargo clippy`) adds hundreds of checks for code that works but is clumsy, slow or error-prone. Each lint has a name, like `clippy::needless_range_loop`, a message and a suggested rewrite. Lints are advice, not errors, and you can accept or silence them with care. Here Clippy sees that `i` is only used to index `v`.',
      errorsSnippet,
      { lints: 'clippy', output: '6', warnings: ['clippy::needless_range_loop'] },
    ),
    explainCE(
      'Read the whole message: help can be wrong',
      'A diagnostic has a headline (`error[E0382]`), a location (`-->`), labelled source lines, `note` lines that tell the story, and `help` lines with a suggested fix. The suggestion fits the error, not always your intent. Here rustc suggests `.clone()` for a value moved in a loop, which would compile, but if the function only needed to read the text, borrowing (`&word`) is the better fix. `rustc --explain E0382` (or the error index page) gives a long explanation of any code.',
      L('fn show(text: String) {', '    println!("{text}");', '}', '', 'fn main() {', '    let word = String::from("hi");', '    for _ in 0..2 {', '        show(word);', '    }', '}'),
      { code: 'E0382', line: 8 },
    ),
    explain(
      'Lints: allow, warn and expect',
      'Every lint can be raised or lowered where it fires: `#[allow(unused_variables)]` silences it, `#[warn(..)]` and `#[deny(..)]` raise it. `#[expect(lint)]` (Rust 1.81) is stricter: it silences the lint, and warns if the lint does not fire any more (`unfulfilled_lint_expectations`), so stale exceptions do not hide. Put the attribute on the smallest item that needs it, with a comment saying why.',
      L('fn main() {', '    #[allow(unused_variables)]', '    let a = 1;', '    #[expect(unused_variables)]', '    let b = 2;', '    println!("ok");', '}'),
      'ok',
    ),
    watch(
      'Follow the snippet. total adds up the items by counting indexes with `for i in 0..v.len()`, then reading `v[i]`. The program is correct and shows 6, but Clippy points out the loop variable is only used for indexing and suggests iterating directly (`for x in v`): shorter, and the bounds check goes away. Warnings that you disagree with can be silenced with `#[allow]`, for example when the index is also needed.',
      { lints: 'clippy', output: '6', warnings: ['clippy::needless_range_loop'] },
    ),
    gotcha(
      'An `#[expect]` that is not needed is itself reported. Here `x` is used, so `unused_variables` never fires, and the expectation is "unfulfilled": rustc warns with `unfulfilled_lint_expectations`. That is the point of expect over allow: you find out when an exception goes stale. The program still runs and shows 1.',
      ceExpect,
      { output: '1', warnings: ['unfulfilled_lint_expectations'] },
    ),
    recap(
      'Read a diagnostic in order: the code, the -->, the labelled lines, notes, then help; one typo can cascade into several errors, so fix the first one first.',
      'help suggests a fix for the error, not necessarily the best one; rustc --explain EXXXX and the error index explain every code.',
      'Clippy (cargo clippy) adds lints such as needless_range_loop; allow silences a lint, expect silences and checks it still fires.',
      'A warning is a hint about code that compiles; treat it as a reason to look, not as noise.',
    ),
  ],
};
