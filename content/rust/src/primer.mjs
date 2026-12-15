// Rust primer: reading Rust and its compiler before lesson 1, for someone who has never programmed. Explain pages, then self-checks
// (never scored), then a recap. Every code sample and self-check is compiled and run by build-stage1.mjs with the pinned rustc
// (the app shows those recorded runs). Facts follow the Rust Book ch. 1 and the error index.
import { L, explain, explainCE, explainPanic, ref, book, errorCode } from './lib.mjs';

const check = (prompt, code, choices, correct, reveal, verify) => ({ kind: 'selfcheck', prompt, ...(code ? { code } : {}), choices, correct, reveal, verify });

const hello = L('fn main() {', '    println!("first");', '    println!("second");', '}');
const typeError = L('fn main() {', '    let count: i32 = "five";', '    println!("{count}");', '}');
const panicCode = L('fn main() {', '    let list = vec![1, 2, 3];', '    println!("start");', '    println!("{}", list[5]);', '    println!("end");', '}');
const typoCode = L('fn main() {', '    let total = 5;', '    println!("{}", totl);', '}');

export default {
  id: 'rust-primer',
  title: 'Reading Rust and its compiler',
  blurb: 'Before the first lesson: what a program is, what the Rust compiler and Cargo do, how to read code and an error message, the difference between a compile error and a panic, and how the lessons here work. No experience needed.',
  minutes: 15,
  sources: [book('ch01-00-getting-started.html', 'Getting started'), errorCode('E0308', 'mismatched types')],
  steps: [
    explain(
      'A program is a list of instructions',
      'A program is a list of instructions for a computer, written in a language it can follow exactly. The computer does nothing clever on its own: it does each instruction precisely, one after another, even when that is not what you meant. Programming is mostly the skill of predicting what a list of instructions will do, then writing instructions that do what you want. This course trains that skill: you read real code, say what it will do, find where it goes wrong and fix it.',
    ),
    explain(
      'rustc, cargo and a crate',
      'You write Rust as plain text. A computer cannot run text, so a program called the compiler, `rustc`, translates it into an executable file, and refuses to if it finds mistakes. A project is called a crate. `cargo` is the tool that manages crates: `cargo new hello` creates one, `cargo run` compiles it and runs the result, and `cargo test` runs its tests. The file `Cargo.toml` describes the crate. Compiling happens first (compile time); the program doing its work comes after (run time).',
    ),
    explain(
      'Statements run top to bottom',
      'Every Rust program starts at `fn main() { ... }`. The instructions inside the braces are statements; each usually sits on its own line and ends with a semicolon `;`. They run in order from the first to the last, each finishing before the next starts. `println!` shows a line of text. So the example shows first, then second. Later lessons show how code can skip statements or repeat them, but the starting point is always top to bottom.',
      hello,
      'first\nsecond',
    ),
    explain(
      'Reading code aloud',
      'The best way to understand a line is to say it in words. `let total = price * 3;` reads "let total be price times three": the right side is worked out first, then the name on the left is attached to the result. A single `=` is not "equals", it means "store". `println!("{}", total)` reads "show total, on a line". Anything after `//` is a comment: a note for people that the compiler skips. Say each line aloud as you go; the lessons do it for you at first.',
      L('fn main() {', '    // price of one apple', '    let price = 4;', '    let total = price * 3;', '    println!("{}", total);', '}'),
      '12',
    ),
    explainCE(
      'Your first compiler error',
      'rustc checks the whole program before it runs anything. When it finds a mistake it prints an error and builds nothing. Read it from the top: `error[E0308]` is the kind of error (the code can be looked up in the error index), `-->` gives file:line:column, and the lines below show your code with the exact spot underlined and a label saying what is wrong. Here a number is expected, and text was supplied. A `help` line, when present, suggests a fix. Always fix the first error first.',
      typeError,
      { code: 'E0308', line: 2 },
    ),
    explainPanic(
      'Compile time versus run time: a panic',
      'Some mistakes cannot be seen before the program runs. `vec![1, 2, 3]` builds a list of three numbers (later chapters explain it) and `list[5]` asks for the item numbered 5, but this list has only three items, so item 5 does not exist. Rust never reads past the end; it stops the program with a panic. A panic prints a message saying where, and every statement before it has already run, so you see `start`; the statements after it never run. A compile error means nothing ran; a panic means the program ran until that point.',
      panicCode,
      'index out of bounds',
      'start',
    ),
    explain(
      'How a lesson works',
      'Rust does not run inside this app. Every example was compiled and run with a real Rust compiler when the course was built, and what you see next to the code is that recorded result, including full compiler messages. To try your own code, install Rust from rust-lang.org and use `cargo run`. Each lesson starts with a guess that is never scored. Then come the "How it works" parts, one idea each, then "Watch it run", "Watch out" and a recap. After those come the checks: they count towards mastery.',
    ),
    explain(
      'Mastery, and how to study',
      'A topic counts as mastered when your recent answers on it average at least 80%, over at least 3 different questions of at least 2 kinds. Hints are allowed but lower the score of that answer. The best way to learn is to predict first: before reading the result, say what you expect it to show, then check. When you are wrong, find out which step you predicted differently. For code that does not compile, predict the error code and the line before you read the message.',
    ),
    check(
      'What does this program show?',
      hello,
      ['second, then first', 'first, then second', 'first only', 'Nothing: it only describes itself'],
      1,
      'The two statements run top to bottom, so first is shown, then second, each on its own line. (Page: Statements run top to bottom.)',
      { checks: [{ code: hello, output: 'first\nsecond' }] },
    ),
    check(
      'What happens when this program is built?',
      typoCode,
      ['It shows 5', 'It shows 0', 'rustc reports an error on line 3 and nothing runs', 'It runs and panics on line 3'],
      2,
      'The name totl was never created (the variable is total), so rustc stops with an error at line 3 before the program exists. (Pages: Your first compiler error; Compile time versus run time.)',
      { checks: [{ code: typoCode, error: { code: 'E0425', line: 3 } }] },
    ),
    check(
      'The fourth line cannot run. What is shown?',
      panicCode,
      ['start', 'start, then end', 'Nothing at all', 'start, then 5'],
      0,
      'Line 3 runs and shows start. Line 4 panics because there is no item 5, so line 5 never runs. A panic keeps the output that came before it. (Page: Compile time versus run time: a panic.)',
      { checks: [{ code: panicCode, panic: 'index out of bounds', output: 'start' }] },
    ),
    {
      kind: 'selfcheck',
      prompt: 'What does `cargo run` do?',
      choices: ['Only checks spelling', 'Compiles the crate with rustc and then runs the result', 'Downloads the lessons', 'Opens a code editor'],
      correct: 1,
      reveal: 'cargo drives rustc: it compiles the crate, and if that succeeds it runs the executable. (Page: rustc, cargo and a crate.)',
      verify: { reasoning: 'The Rust Book ch. 1.3: cargo run compiles the project and then runs the resulting executable.' },
    },
    {
      kind: 'selfcheck',
      prompt: 'Which parts of a lesson count towards mastering its topic?',
      choices: ['The warm-up guess', 'The checks at the end', 'The recorded runs in the explain parts', 'All of them'],
      correct: 1,
      reveal: 'Only the checks count. The warm-up guess and the examples are there to explore, and never change your score. (Page: How a lesson works.)',
      verify: { reasoning: 'The app grades only checks (questions); guesses and recorded runs are never stored as attempts.' },
    },
    {
      kind: 'recap',
      points: [
        'A program is a list of instructions run top to bottom; rustc translates the text into an executable and cargo drives it.',
        'fn main is where it starts, a statement ends in a semicolon, println! shows a line, // starts a comment.',
        'A compile error (error[E....], --> file:line) means nothing ran; a panic means the program ran until that point and kept its earlier output.',
        'Predict first, then check; fix the first error first.',
      ],
    },
  ],
};
