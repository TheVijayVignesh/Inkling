// Rust Chapter 0 · First steps (1/3): rust-hello, rust-variables, rust-numbers. For a complete beginner: one idea per part, every
// line explained. Facts follow the Rust Book ch. 1 and 3 and the error index (E0425, E0423, E0384, E0381, E0308). Every example is
// compiled and run by build-stage1.mjs with the pinned rustc; parts meant not to compile record rustc's message.
import { L, guess, explain, explainCE, explainPanic, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-hello': [
    book('ch01-02-hello-world.html', 'Hello, World!'),
    book('ch01-03-hello-cargo.html', 'Hello, Cargo!'),
    errorCode('E0425', 'unresolved name'),
  ],
  'rust-variables': [
    book('ch03-01-variables-and-mutability.html', 'Variables and mutability'),
    errorCode('E0384', 'assigning twice to an immutable variable'),
    errorCode('E0381', 'use of a possibly uninitialized variable'),
  ],
  'rust-numbers': [
    book('ch03-02-data-types.html', 'Data types'),
    std('std/primitive.i32.html', 'the integer types (checked_add, wrapping_add)'),
    errorCode('E0277', 'a trait bound is not satisfied'),
  errorCode('E0308', 'mismatched types'),
  ],
};

// ---------------------------------------------------------------- rust-hello
export const helloSnippet = L('// My first program', 'fn main() {', '    println!("Hello, Rust!");', '    println!("2 + 3 = {}", 2 + 3);', '}');
const helloTypo = L('fn main() {', '    let name = "Ferris";', '    println!("Hello, {nme}!");', '}');
const helloSemi = L('fn main() {', '    println!("one")', '    println!("two");', '}');
const helloBang = L('fn main() {', '    println("Hello");', '}');

// ---------------------------------------------------------------- rust-variables
export const variablesSnippet = L(
  'fn main() {',
  '    let apples = 3;',
  '    let mut basket = 10;',
  '    basket = basket + apples;',
  '    let basket = basket * 2; // a new variable that reuses the name',
  '    println!("{apples} {basket}");',
  '}',
);
const varFrozen = L('fn main() {', '    let x = 5;', '    x = 6;', '    println!("{x}");', '}');
const varMut = L('fn main() {', '    let mut x = 5;', '    println!("{x}");', '    x = 6;', '    println!("{x}");', '}');
const varShadow = L('fn main() {', '    let spaces = "   ";', '    let spaces = spaces.len();', '    println!("{spaces}");', '}');
const varUnused = L('fn main() {', '    let used = 1;', '    let forgotten = 2;', '    println!("{used}");', '}');
const varUninit = L('fn main() {', '    let total: i32;', '    println!("{total}");', '}');

// ---------------------------------------------------------------- rust-numbers
export const numbersSnippet = L(
  'fn main() {',
  '    let apples: i32 = 17;',
  '    let people = 5;',
  '    println!("{} each", apples / people);',
  '    println!("{} left over", apples % people);',
  '    let price = 2.5;',
  '    println!("{}", price * 4.0);',
  '    println!("{}", 300_i32 as u8);',
  '}',
);
const numMixed = L('fn main() {', '    let whole = 4;', '    let part = 0.5;', '    println!("{}", whole + part);', '}');
const numOverflow = L('fn add(a: u8, b: u8) -> u8 {', '    a + b', '}', '', 'fn main() {', '    println!("start");', '    println!("{}", add(250, 10));', '    println!("end");', '}');
const numChecked = L('fn main() {', '    let big: u8 = 250;', '    println!("{:?}", big.checked_add(10));', '    println!("{}", big.wrapping_add(10));', '    println!("{}", big.saturating_add(10));', '}');

export default {
  // ------------------------------------------------------------ rust-hello
  'rust-hello': [
    guess(
      'Before anything else, a guess. This is a complete Rust program. What does it show when it runs?',
      L('fn main() {', '    println!("one");', '    println!("two");', '}'),
      ['one, then two, each on its own line', 'two, then one', 'Only one', 'Nothing: it only describes itself'],
      0,
      'A program is a list of instructions, carried out from the top to the bottom. Each `println!` shows its text and then moves to a new line, so you see one and then two.',
      'one\ntwo',
    ),
    explain(
      'A program is a list of instructions',
      'A program is a list of instructions for a computer. You write them as plain text called source code, in a file. A computer cannot follow that text directly, so a tool called a compiler translates it into an executable, a file the computer can run. Rust\'s compiler is named `rustc`; `cargo` is the tool that drives it. In a terminal, `cargo new hello` makes a project and `cargo run` builds it and runs it. There are two moments: compile time (the translation) and run time (the program doing its job).',
    ),
    explain(
      'fn main, statements and println!',
      'Every Rust program starts at `fn main() { ... }`: a function (a named group of instructions) called main. The curly braces hold its instructions, one per line, each ending in a semicolon: those are statements. `println!` shows a line of text (the `!` marks a macro, a built-in helper). Text goes in double quotes. A `{}` inside the quotes is a hole filled by the next value after the comma, and `2 + 3` is worked out first. Everything after `//` is a comment for people; the compiler skips it.',
      helloSnippet,
      'Hello, Rust!\n2 + 3 = 5',
    ),
    explainCE(
      'The compiler reads your typo',
      'Before the program exists, rustc checks every name you use. Here line 3 asks to show `nme` (a name inside the braces of a hole shows that variable, as lesson 2 explains), but the only name is `name`, so the build stops and nothing runs. Read the message from the top: `error[E0425]` is the kind of error (look it up by that code), the arrow `-->` gives file:line:column, and the labelled lines show the exact spot. A `help` line often suggests the fix. Read the first error first.',
      helloTypo,
      { code: 'E0425', line: 3 },
    ),
    explainCE(
      'Every statement ends in a semicolon',
      'The semicolon is the full stop of a statement. Leave it off line 2 and rustc cannot tell where one instruction ends and the next begins. This kind of error has no E-code; the message itself says what was expected. Notice rustc points at the end of the line where the `;` belongs, not at line 3.',
      helloSemi,
      { contains: 'expected `;`', line: 2 },
    ),
    watch(
      'Follow the program top to bottom. The comment on line 1 is skipped. Line 3 shows its text exactly as written between the quotes (the quotes themselves are not shown). On line 4 the `{}` is filled with 2 + 3, which is worked out first, so the second line of output ends in 5.',
      'Hello, Rust!\n2 + 3 = 5',
    ),
    gotcha(
      'Writing `println("Hello")` without the `!` is a mistake beginners make all the time. Without the `!` rustc looks for a function named println and finds only the macro, so the build stops with error E0423. The `!` is part of the name.',
      helloBang,
      undefined,
      { code: 'E0423', line: 2 },
    ),
    recap(
      'Source code is translated by the compiler (rustc) into an executable; cargo run does both steps.',
      'A program starts at fn main; each statement ends in a semicolon; // starts a comment.',
      'println! shows a line of text; a {} hole is filled by the next value after the comma.',
      'Read a compiler error from the top: the E-code, the --> position, then the help line.',
    ),
  ],

  // ------------------------------------------------------------ rust-variables
  'rust-variables': [
    guess(
      'A guess first. What happens when this program is built and run?',
      varFrozen,
      ['It shows 6', 'It shows 5', 'rustc refuses to compile it', 'It shows 5 and then 6'],
      2,
      'In Rust a variable cannot be changed unless you say so. `let x = 5;` makes x fixed, so line 3 is rejected with error E0384 and nothing runs.',
      undefined,
      { error: { code: 'E0384', line: 3 } },
    ),
    explain(
      'A variable is a name for a value',
      'A variable gives a value a name so you can use it again. `let apples = 3;` reads "let apples be 3": the right side is worked out and the name on the left is attached to it. You can then write `{apples}` inside a println! string to show it. Choose names that say what the value is, in lowercase words joined by underscores, such as `total_price`.',
      L('fn main() {', '    let apples = 3;', '    let total_price = apples * 2;', '    println!("{apples} apples cost {total_price}");', '}'),
      '3 apples cost 6',
    ),
    explainCE(
      'Fixed by default, changeable with mut',
      'Rust makes every variable fixed unless you add `mut` (short for mutable). That is a safety feature: when you read code you know a fixed name never changes. Assigning to one twice is rejected with E0384; read the `help` line, which proposes adding `mut`. Only use `mut` for values that really change.',
      varFrozen,
      { code: 'E0384', line: 3 },
    ),
    explain(
      'Changing a mut variable',
      'With `let mut x = 5;` the name can be given a new value later with a plain `x = 6;` (no `let` this time). The old value is replaced, and everything after the assignment sees the new one. The new value must be the same kind of thing: a number stays a number.',
      varMut,
      '5\n6',
    ),
    explain(
      'Shadowing: reusing a name with let',
      'Writing `let` again with the same name creates a brand-new variable that hides the old one; this is called shadowing. Unlike `mut`, the new variable may hold a different kind of value, which is useful for converting: here the text of spaces becomes the number of spaces. The old one is not changed, only hidden; inside a pair of braces `{ }` the new name lasts only until the closing brace.',
      varShadow,
      '3',
    ),
    explain(
      'Warnings are advice, errors are stops',
      'Rustc reports two kinds of message. An error stops the build. A warning does not: the program still compiles and runs, but the compiler is telling you something looks wrong. A variable you create and never use gets the warning `unused_variables` (the fix is to use it, or start its name with an underscore). Treat warnings as errors you have not met yet.',
      varUnused,
      { output: '1', warnings: ['unused_variables'] },
    ),
    watch(
      'Follow the snippet. apples is fixed at 3. basket starts at 10 and is mut, so line 4 may replace it with 10 + 3 = 13. Line 5 uses `let` again: a new variable also named basket is made from 13 * 2, which hides the old one. Line 6 therefore shows apples (3) and the new basket (26).',
      '3 26',
    ),
    gotcha(
      'A variable can be declared without a value, but it cannot be read until it has one. Here `total` is only declared, so line 3 is rejected with E0381 instead of showing some leftover value, which is what other languages might show. Rust never lets you read a value that was never given.',
      varUninit,
      undefined,
      { code: 'E0381', line: 3 },
    ),
    recap(
      'let creates a variable; variables are fixed unless you write let mut.',
      'Assigning to a fixed variable twice is error E0384; reading one with no value is E0381.',
      'Shadowing (let again with the same name) makes a new variable, even of a different kind.',
      'A warning such as unused_variables does not stop the build, but it is worth fixing.',
    ),
  ],

  // ------------------------------------------------------------ rust-numbers
  'rust-numbers': [
    guess(
      'A guess first. What does this program show?',
      L('fn main() {', '    println!("{}", 7 / 2);', '    println!("{}", 7 % 2);', '}'),
      ['3.5 and 1', '3 and 1', '3 and 0', '4 and 1'],
      1,
      'With whole numbers, `/` divides and throws the fraction away (7 / 2 is 3), and `%` gives what is left over, the remainder (7 % 2 is 1).',
      '3\n1',
    ),
    explain(
      'Whole numbers come in sizes',
      'Rust has several whole-number types. The name says the size in bits: `i32` is a 32-bit signed integer (it can be negative, about plus or minus two billion), `u8` is unsigned (0 to 255), `i64` is bigger, and `usize` is the unsigned type used to count items in memory. If you do not choose, a plain whole number is an `i32`. To choose, write the type after the name: `let age: u8 = 30;`, or glue it to the number: `30_u8` (underscores just help reading).',
      L('fn main() {', '    let age: u8 = 30;', '    let big = 3_000_000_000_i64;', '    let items: usize = 4;', '    println!("{age} {big} {items}");', '}'),
      '30 3000000000 4',
    ),
    explain(
      'Division and remainder; decimals are f64',
      'Numbers with a decimal point are floating-point numbers, `f64` by default. Whole-number division drops the fraction, so 17 / 5 is 3 and 17 % 5 is 2 (for a negative left side `%` keeps its sign: -7 % 3 is -1, and `rem_euclid` gives 2); with decimals, 2.5 * 4.0 is exactly 10 and shows as 10. The two families never mix without help: you cannot add a whole number to a decimal, and writing `4.0` rather than `4` is how you make a decimal.',
      numbersSnippet.split('\n').filter((l) => !l.includes('as u8')).join('\n'),
      '3 each\n2 left over\n10',
    ),
    explainCE(
      'Mixing integers and decimals',
      'Rust will not guess what you meant when kinds differ. Adding a whole number to a decimal is error E0277: the label says there is no way to add `{float}` to `{integer}`. (Handing the wrong kind to a place that expects another, such as `let x: f64 = whole;`, is E0308, "mismatched types".) The fix is to convert one side on purpose. The next part shows how.',
      numMixed,
      { code: 'E0277', line: 4 },
    ),
    explain(
      'as converts; overflow is checked',
      '`value as f64` converts a number to another type on purpose. Converting down loses information: `300_i32 as u8` is 44, because a u8 only holds 0 to 255, and `3.99 as i32` is 3, the fraction dropped. Arithmetic itself can overflow: 250 + 10 does not fit in a u8. In a debug build (what cargo run does) overflow stops the program with a panic; in a release build it wraps silently. To choose the behaviour, use `checked_add` (returns None if it does not fit), `wrapping_add` or `saturating_add`. In the example, `{:?}` shows a value the way a programmer reads it (lesson 4 explains it), and `None` means "no value": the sum did not fit.',
      numChecked,
      'None\n4\n255',
    ),
    watch(
      'Follow the snippet. 17 / 5 is whole-number division, so each gets 3, and 17 % 5 leaves 2. The decimal sum is 2.5 times 4.0, which is 10, and a decimal that is a whole value prints without the point. The last line casts 300 to a u8, which keeps only the bits that fit: 300 - 256 = 44.',
      '3 each\n2 left over\n10\n44',
    ),
    gotcha(
      'In a debug build, overflow is not silent. `add(250, 10)` does not fit in a u8, so the program stops inside add (line 2) with a panic, "attempt to add with overflow". Output printed before the panic stays ("start"), and nothing after it runs ("end" never shows). A panic is an error found while the program runs, unlike the compile errors before.',
      numOverflow,
      { panic: { contains: 'attempt to add with overflow', line: 2 }, output: 'start' },
    ),
    recap(
      'Integers (i32, u8, i64, usize) and decimals (f64) are different kinds; a plain whole number is an i32.',
      '/ on whole numbers drops the fraction, % gives the remainder.',
      'Mixing kinds in arithmetic is error E0277 (E0308 when assigning); convert on purpose with as.',
      'Overflow panics in debug builds; checked_add, wrapping_add and saturating_add choose what happens instead.',
    ),
  ],
};
