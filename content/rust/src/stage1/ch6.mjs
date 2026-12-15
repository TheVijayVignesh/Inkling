// Rust Chapter 6 · Real programs: checks for rust-modules-cargo, rust-testing, rust-compiler-errors. See ch0a.mjs for the key rules. Test checks run
// in test mode (rustc --test, one thread), Clippy checks with lints: 'clippy'.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { modulesSnippet, testingSnippet, errorsSnippet } from '../steps/ch6.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;
const assertNoDebug = L('#[derive(PartialEq)]', 'struct Point {', '    x: i32,', '}', '', 'fn main() {', '    assert_eq!(Point { x: 1 }, Point { x: 1 });', '}');
const labelsProg = L('fn main() {', '    let mut v = vec![1, 2, 3];', '    let total = v.len();', '    let first = &v[0];', '    v.push(4);', '    println!("{first} {total}");', '}');
const labelsFix = L('fn main() {', '    let mut v = vec![1, 2, 3];', '    let total = v.len();', '    let first = &v[0];', '    println!("{first} {total}");', '    v.push(4);', '}');

// modules
const SH = ['mod shapes {', '    pub struct Circle { pub r: f64, id: u32 }', '    impl Circle {', '        pub fn new(r: f64) -> Circle { Circle { r, id: 7 } }', '    }', '    pub mod util {', '        pub fn double(x: f64) -> f64 { super::helper(x) * 2.0 }', '    }', '    fn helper(x: f64) -> f64 { x }', '}'];
const shProg = (...body) => L('#![allow(dead_code)]', ...SH, 'fn main() {', ...body.map((l) => '    ' + l), '}');
const privFix = L('mod bank {', '    fn fee() -> u32 { 5 }', '    pub fn charge(n: u32) -> u32 { n + fee() }', '}', 'fn main() {', '    println!("{}", bank::charge(10) + bank::fee());', '}');
const privProg = L('mod bank {', '    fn fee() -> u32 { 5 }', '    pub fn charge(n: u32) -> u32 { n + fee() }', '}', 'fn main() {', '    println!("{}", bank::charge(10) + bank::fee());', '}');
const useTypo = L('mod tools {', '    pub fn hammer() -> u32 { 1 }', '}', 'use tools::hamer;', 'fn main() {', '    println!("{}", tools::hammer());', '}');
// testing
const testRun = (body) => L('#[cfg(test)]', 'mod tests {', '    #[test]', ...body.map((l) => '    ' + l), '}', 'fn main() {}');
const mixTests = L('pub fn sq(n: i32) -> i32 { n * n }', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[test]', '    fn a() { assert_eq!(sq(3), 9); }', '    #[test]', '    fn b() { assert_eq!(sq(-2), 4); }', '    #[test]', '    fn c() { assert_eq!(sq(4), 8); }', '}', 'fn main() {}');
const shouldBad = L('pub fn head(v: &[i32]) -> i32 { v[0] }', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[test]', '    #[should_panic(expected = "empty")]', '    fn empty_slice() { head(&[]); }', '}', 'fn main() {}');
const failFix = L('pub fn triple(n: i32) -> i32 { n * 3 }', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[test]', '    fn triples() {', '        assert_eq!(triple(4), 7);', '    }', '}', 'fn main() {}');
// compiler errors
const typoProg = L('fn main() {', '    let count = 2;', '    let a = cout + 1;', '    let b = cout * 2;', '    let c = cout - 1;', '    println!("{a} {b} {c}");', '}');
const lenZero = L('fn main() {', '    let v: Vec<i32> = Vec::new();', '    if v.len() == 0 {', '        println!("empty");', '    }', '}');
const lintProg = (stmt) => L('fn main() {', ...stmt.map((l) => '    ' + l), '    println!("ok");', '}');

export default [
  // ------------------------------------------------------------ rust-modules-cargo
  {
    concept: 'rust-modules-cargo',
    lesson: {
      mentalModel:
        'mod groups items and sets visibility: everything is private to its module unless marked pub (E0603 from outside), while child modules may use their ancestors\' private items. Paths start at crate:: (the root), self:: or super:: (the parent); use brings a name into scope and pub use re-exports it. A crate is a binary (src/main.rs) or a library (src/lib.rs); Cargo.toml lists dependencies (semver), features and workspaces, and cargo build, run, test and check drive it. A bad import is E0432, a bad path in code is E0433.',
      snippet: modulesSnippet,
      gotcha: 'shape::area() with a module that does not exist is E0433; a bad use line is E0432.',
    },
    questions: [
      po('a', 1, 'A child module reaches its parent with super. What does this program show?', L('mod outer {', '    fn base() -> i32 { 10 }', '    pub mod inner {', '        pub fn value() -> i32 { super::base() + 1 }', '    }', '}', 'fn main() {', '    println!("{}", outer::inner::value());', '}'), ['base is private but a child may use it.', 'Add one to what base gives.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0603). On which line does it report the private function?', privProg),
        ['Line 2, the definition of fee', 'Line 3, the call inside the module', 'Line 6, the call from main', 'Line 5, main'],
        2,
        ['Code inside the module may use fee; code outside may not.', 'Which line is outside the module?'],
        { checks: [rejects(privProg, 'E0603', 6)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a use line names something that does not exist. Which error code does it report? (Answer like E0000.)', useTypo),
        ['E0432'],
        'text',
        ['The message says unresolved import.', 'It is for use lines; the code for paths in code is E0433.'],
        { checks: [rejects(useTypo, 'E0432', 4)] },
      ),
      po('d', 2, 'pub use makes a deeper item available at a shorter path. What does this program show?', L('mod shapes {', '    mod inner {', '        pub fn area(w: u32, h: u32) -> u32 { w * h }', '    }', '    pub use self::inner::area;', '}', 'fn main() {', '    println!("{}", shapes::area(3, 4));', '}'), ['The function lives in a private child, but is re-exported.', 'Multiply 3 by 4.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0603). Which one line should change so that it shows 20?',
        privFix,
        [2],
        { line: 2, text: '    pub fn fee() -> u32 { 5 }' },
        '20',
        ['main calls fee directly.', 'The function must be visible outside its module.'],
      ),
      fb('f', 3, 'Fill the blank with the path start that means "the parent module".', L('mod a {', '    pub fn base() -> i32 { 5 }', '    pub mod b {', '        pub fn up() -> i32 { ___::base() * 2 }', '    }', '}', 'fn main() {', '    println!("{}", a::b::up());', '}'), [['super']], '10', ['It is the word used to climb one level.', 'Five letters.']),
      multi(
        'g',
        3,
        'Which of these lines in main compile? (The module `shapes` is the one in the lesson.)',
        ['shapes::util::double(1.0)', 'shapes::helper(1.0)', 'shapes::Circle::new(1.0).id', 'shapes::Circle::new(1.0).r', 'crate::shapes::util::double(2.0)'],
        [0, 3, 4],
        ['pub makes an item visible outside its module.', 'Private fields and functions stay inside.'],
        {
          checks: [
            { code: shProg('println!("{}", shapes::util::double(1.0));'), output: '2' },
            rejects(shProg('println!("{}", shapes::helper(1.0));'), 'E0603', 13),
            rejects(shProg('println!("{}", shapes::Circle::new(1.0).id);'), 'E0616', 13),
            { code: shProg('println!("{}", shapes::Circle::new(1.0).r);'), output: '1' },
            { code: shProg('println!("{}", crate::shapes::util::double(2.0));'), output: '4' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-testing
  {
    concept: 'rust-testing',
    lesson: {
      mentalModel:
        'A test is a function marked #[test] that passes unless it panics: assert!, assert_eq! (it shows left and right) and assert_ne! check things. Tests live in a #[cfg(test)] mod tests with use super::*, so they can see private items of the parent. #[should_panic(expected = "..")] passes only if the panic message contains the text, a test may return Result<(), E> (so it can use ?), and #[ignore] skips it. Integration tests (tests/) and doc tests use only the public API. A failure is read from the transcript: the test name, then left and right.',
      snippet: testingSnippet,
      verify: { mode: 'test', contains: 'test result: ok. 3 passed', exit: 0 },
      gotcha: 'A test module must name what it tests: without use super::* the function is not in scope (E0425).',
    },
    questions: [
      po('a', 1, 'assert_eq! stops the program only when the two sides differ. What does this program show?', main('let a = 6 / 2;', 'assert_eq!(a, 3);', 'assert_ne!(a, 4, "should differ");', 'assert!(a > 1);', 'println!("all good {a}");'), ['Each assertion is true here, so none panics.', 'Division of whole numbers.']),
      mcq(
        'b',
        2,
        q('Three tests run with cargo test. What does the summary line report?', mixTests),
        ['3 passed', '2 passed; 1 failed', '1 passed; 2 failed', 'No tests were found'],
        1,
        ['Work out sq for each of the three assertions.', 'A failing assertion fails only its own test.'],
        { checks: [{ code: mixTests, mode: 'test', exit: 101, contains: 'test result: FAILED. 2 passed; 1 failed' }] },
      ),
      mcq(
        'c',
        2,
        q('The tests module holds two functions, and only one carries the attribute #[test]. How many tests does cargo test report running?', L('#[cfg(test)]', 'mod tests {', '    #[test]', '    fn marked() { assert!(true); }', '    fn helper() -> i32 { 3 }', '}', 'fn main() {}')),
        ['2', '0', 'It depends on the function names', '1'],
        3,
        ['Only the attribute decides what runs as a test.', 'A plain function in the module is just a function.'],
        { checks: [{ code: L('#[cfg(test)]', 'mod tests {', '    #[test]', '    fn marked() { assert!(true); }', '    #[allow(dead_code)]', '    fn helper() -> i32 { 3 }', '}', 'fn main() {}'), mode: 'test', contains: 'running 1 test' }] },
      ),
      mcq(
        'd',
        2,
        q('This test uses #[should_panic(expected = "empty")]. What is the result of cargo test?', shouldBad),
        ['It passes: the function panics', 'It fails: the panic message does not contain "empty"', 'rustc rejects the file', 'It is skipped'],
        1,
        ['expected checks the text of the panic message.', 'What message does an out-of-range index give?'],
        { checks: [{ code: shouldBad, mode: 'test', exit: 101, contains: '1 failed' }] },
      ),
      fix(
        'e',
        3,
        'This test fails: it asserts the wrong number. Which one line should change so that cargo test passes?',
        failFix,
        [9],
        { line: 9, text: '        assert_eq!(triple(4), 12);' },
        { mode: 'test', contains: 'test result: ok. 1 passed', exit: 0 },
        ['Work out what triple gives for 4.', 'The fix is in the assertion.'],
        { mode: 'test' },
      ),
      fb('f', 3, 'Fill the blank with the attribute name so that the function runs as a test.', L('pub fn add(a: i32, b: i32) -> i32 { a + b }', '', '#[cfg(test)]', 'mod tests {', '    use super::*;', '', '    #[___]', '    fn adds() { assert_eq!(add(2, 2), 4); }', '}', 'fn main() {}'), [['test']], { mode: 'test', contains: '1 passed', exit: 0 }, ['The same word as the module name without the s.', 'It is also what you do before an exam.']),
      multi(
        'g',
        3,
        'Each snippet is the body of a single #[test] function. Which tests pass?',
        ['assert_eq!(2 + 2, 4);', 'assert_ne!(1, 1);', 'assert!("rust".len() == 4);', 'assert_eq!(0.1 + 0.2, 0.3);', 'let v: Vec<i32> = Vec::new(); assert!(v.is_empty());'],
        [0, 2, 4],
        ['Floating-point sums are not always exact.', 'assert_ne! needs different values.'],
        {
          checks: [
            { code: testRun(['fn t() { assert_eq!(2 + 2, 4); }']), mode: 'test', contains: '1 passed; 0 failed' },
            { code: testRun(['fn t() { assert_ne!(1, 1); }']), mode: 'test', exit: 101, contains: '1 failed' },
            { code: testRun(['fn t() { assert!("rust".len() == 4); }']), mode: 'test', contains: '1 passed; 0 failed' },
            { code: testRun(['fn t() { assert_eq!(0.1 + 0.2, 0.3); }']), mode: 'test', exit: 101, contains: '1 failed' },
            { code: testRun(['fn t() { let v: Vec<i32> = Vec::new(); assert!(v.is_empty()); }']), mode: 'test', contains: '1 passed; 0 failed' },
          ],
        },
      ),
      sa(
        'h',
        3,
        q('assert_eq! shows both sides when they differ. rustc rejects this program because Point has no way to be shown. Which error code does it report? (Answer like E0000.)', assertNoDebug),
        ['E0277'],
        'text',
        ['assert_eq! needs PartialEq to compare and Debug to print the two values.', 'The message says `Point` doesn\'t implement `Debug`.'],
        { checks: [rejects(assertNoDebug, 'E0277')] },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-compiler-errors
  {
    concept: 'rust-compiler-errors',
    lesson: {
      mentalModel:
        'Read a diagnostic in order: the headline with the code, the --> position, the labelled source lines, the notes and then the help. One mistake can cascade into several errors, so fix the first one first and rebuild. A help suggestion fits the error, not always your intent; rustc --explain EXXXX and the error index explain every code. Warnings are lints, and a lint can be silenced with #[allow] or with #[expect] (Rust 1.81), which warns if it no longer fires (unfulfilled_lint_expectations). Clippy (cargo clippy) adds lints such as clippy::needless_range_loop.',
      snippet: errorsSnippet,
      verify: { lints: 'clippy', output: '6', warnings: ['clippy::needless_range_loop'] },
      gotcha: 'An #[expect] that no longer matches a warning is reported as unfulfilled_lint_expectations.',
    },
    questions: [
      po('a', 1, 'An allow attribute silences a warning but changes nothing else. What does this program show?', main('#[allow(unused_variables)]', 'let spare = 99;', 'let used = 5;', 'println!("{}", used * 2);'), ['The attribute only affects the warning.', 'Only used is read.']),
      mcq(
        'b',
        2,
        q('One misspelled name is used three times. On which line does rustc report the first error?', typoProg),
        ['Line 2', 'Line 3', 'Line 4', 'Line 6'],
        1,
        ['Errors are reported in the order they appear in the file.', 'The name is first used after it is defined.'],
        { checks: [rejects(typoProg, 'E0425', 3)] },
      ),
      mcq(
        'c',
        2,
        q('Clippy flags this loop. Which lint does it report?', L('fn main() {', '    let v = [4, 5, 6];', '    for i in 0..v.len() {', '        println!("{}", v[i]);', '    }', '}')),
        ['clippy::needless_range_loop', 'clippy::len_zero', 'clippy::manual_map', 'unused_variables'],
        0,
        ['The loop variable is only used to index the array.', 'The name mentions a range that is not needed.'],
        { checks: [{ code: L('fn main() {', '    let v = [4, 5, 6];', '    for i in 0..v.len() {', '        println!("{}", v[i]);', '    }', '}'), lints: 'clippy', warnings: ['clippy::needless_range_loop'], output: '4\n5\n6' }] },
      ),
      po('d', 2, 'expect silences a lint that fires. What does this program show?', L('fn main() {', '    #[expect(unused_variables)]', '    let unused = 1;', '    let shown = 3;', '    println!("{}", shown + 4);', '}'), ['The lint fires for unused, so the expectation is met.', 'Only shown is printed.']),
      fix(
        'e',
        3,
        'Clippy warns about the length check (clippy::len_zero). Which one line should change so that the program is warning-free and still shows empty?',
        lenZero,
        [3],
        { line: 3, text: '    if v.is_empty() {' },
        { lints: 'clippy', output: 'empty' },
        ['Clippy suggests a method for this check.', 'The method name says what it asks.'],
        { lints: 'clippy' },
      ),
      fb('f', 3, 'Without the attribute, rustc warns "unused variable: `spare`". Fill the blank with the name of the lint behind that warning, so that the attribute silences exactly that warning and no other.', L('fn main() {', '    #[allow(___)]', '    let spare = 1;', '    println!("ok");', '}'), [['unused_variables']], 'ok', ['rustc names the lint in a note under the warning; lint names are snake_case and often plural, as in unused_imports.', 'The name is two words joined by an underscore.']),
      multi(
        'g',
        3,
        'Each snippet is in fn main, followed by println!("ok"). Which compile with no warning at all?',
        ['let x = 1;', 'let _x = 1;', '#[allow(unused_variables)] let x = 1;', '#[expect(unused_variables)] let x = 1;', '#[expect(unused_variables)] let x = 1; println!("{x}");'],
        [1, 2, 3],
        ['An unused variable warns unless it is silenced.', 'An expectation that does not fire is a warning of its own.'],
        {
          checks: [
            { code: lintProg(['let x = 1;']), output: 'ok', warnings: ['unused_variables'] },
            { code: lintProg(['let _x = 1;']), output: 'ok' },
            { code: lintProg(['#[allow(unused_variables)]', 'let x = 1;']), output: 'ok' },
            { code: lintProg(['#[expect(unused_variables)]', 'let x = 1;']), output: 'ok' },
            { code: lintProg(['#[expect(unused_variables)]', 'let x = 1;', 'println!("{x}");']), output: '1\nok', warnings: ['unfulfilled_lint_expectations'] },
          ],
        },
      ),
      mcq(
        'h',
        3,
        q('rustc reports E0502 for this program. Its labels say: line 4 `immutable borrow occurs here`, line 5 `mutable borrow occurs here`, line 6 `immutable borrow later used here`. Which change fixes it without cloning?', labelsProg),
        ['Move line 6 above line 5, so the borrow ends before the push', 'Write `let mut first = &v[0];` on line 4', 'Write `let first = &mut v[0];` on line 4', 'Replace the push on line 5 with `v.clear();`'],
        0,
        ['The last label shows where the borrow is still needed.', 'A borrow ends at its last use: make that use come earlier.'],
        {
          checks: [
            { code: labelsFix, output: '1 3' },
            rejects(labelsProg.replace('    let first = &v[0];', '    let mut first = &v[0];'), 'E0502'),
            rejects(labelsProg.replace('    let first = &v[0];', '    let first = &mut v[0];'), 'E0499'),
            rejects(labelsProg.replace('v.push(4);', 'v.clear();'), 'E0502'),
          ],
        },
      ),
    ],
  },
];
