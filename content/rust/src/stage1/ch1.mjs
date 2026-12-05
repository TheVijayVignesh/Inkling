// Rust Chapter 1 · Ownership and borrowing: the checks. rust-ownership is the WORKED EXAMPLE of the track: predict_output keys are
// filled by the build from a real run (src/keys.json); every other key is tied to a program the build compiles (and runs), including
// the programs rustc must reject (rejects(code, 'E0382', line)). Compile-error questions ask for a line, an error code or a choice,
// never for message text (it changes between rustc versions).
import { L, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { ownershipSnippet } from '../steps/ch1.mjs';

const takeVec = L('fn take(v: Vec<i32>) -> usize {', '    v.len()', '}', '', 'fn main() {', '    let v = vec![1, 2, 3];', '    let n = take(v);', '    println!("{n} {}", v.len());', '}');
const moveOutOfIndex = L('fn main() {', '    let names = vec![String::from("Ann"), String::from("Bo")];', '    let first = names[0];', '    println!("{first}");', '}');
const copies = L(
  'fn main() {',
  '    let (a, b, c, d) = (5_i32, true, \'x\', (1_i32, 2.5_f64));',
  '    let (a2, b2, c2, d2) = (a, b, c, d);',
  '    println!("{a} {b} {c} {d:?} {a2} {b2} {c2} {d2:?}");',
  '}',
);
const stringMoves = L('fn main() {', '    let s = String::from("x");', '    let t = s;', '    println!("{s} {t}");', '}');
const vecMoves = L('fn main() {', '    let v: Vec<u8> = vec![1];', '    let w = v;', '    println!("{v:?} {w:?}");', '}');

export default [
  // ------------------------------------------------------------ rust-ownership
  {
    concept: 'rust-ownership',
    lesson: {
      mentalModel:
        'Every value has exactly one owner, a variable. When the owner goes out of scope, the value is dropped and its memory freed. Assigning a String or a Vec to another variable, or passing it to a function, moves it: the new name owns it and the old name cannot be used again (rustc rejects that with E0382 before anything runs). Small Copy types such as integers, bool and char are copied instead. To use a value without taking it, borrow it with &; to have two independent values, clone().',
      snippet: ownershipSnippet,
      gotcha: '`for n in names` moves the whole vector into the loop, so names cannot be used after it; loop over `&names` to keep it.',
    },
    questions: [
      po(
        'a',
        1,
        'Which values are copied and which are cloned? What does this program print?',
        L('fn main() {', '    let a = 7;', '    let b = a;', '    let s = String::from("x");', '    let t = s.clone();', '    println!("{a} {b} {s} {t}");', '}'),
        ['An i32 is Copy: `let b = a;` leaves a usable.', 'clone() makes a second String, so s still owns the first one.'],
      ),
      mcq(
        'b',
        2,
        `rustc refuses to compile this program. On which line does it report the error?\n${'```rust\n' + takeVec + '\n```'}`,
        ['Line 6, where v is created', 'Line 7, where v is passed to take', 'Line 8, where v.len() is called', 'None: it compiles and prints 3 3'],
        2,
        ['Passing v to take moves it into the parameter.', 'rustc reports the use after the move, not the move itself (the move is a note).'],
        { checks: [rejects(takeVec, 'E0382', 8)] },
      ),
      fix(
        'c',
        2,
        'rustc rejects this program (E0382). Which one line should change so that both lines print the full text?',
        L('fn main() {', '    let summary = String::from("3 tests passed");', '    let report = summary;', '    println!("Report: {report}");', '    println!("Summary: {summary}");', '}'),
        [3],
        { line: 3, text: '    let report = summary.clone();' },
        'Report: 3 tests passed\nSummary: 3 tests passed',
        ['Find the line where summary stops being the owner.', 'Two names that both print the text need two Strings.'],
      ),
      sa(
        'd',
        3,
        `Indexing a vector gives you a place inside it, not a new value. rustc rejects this program. Which error code does it report? (Answer like E0000.)\n${'```rust\n' + moveOutOfIndex + '\n```'}`,
        ['E0507'],
        'text',
        ['It is not E0382: nothing was moved yet. The program tries to move out of the vector.', 'A Vec cannot let one element walk away, which would leave a hole: borrow it (&names[0]) or clone it.'],
        { checks: [rejects(moveOutOfIndex, 'E0507', 3)] },
      ),
      multi(
        'e',
        3,
        'For which of these types does `let y = x;` leave x still usable (the type is Copy)?',
        ['i32', 'String', 'bool', 'Vec<u8>', 'char', '(i32, f64)'],
        [0, 2, 4, 5],
        ['Copy types live entirely in the variable: no memory elsewhere to own.', 'A tuple is Copy when every element is.'],
        { checks: [{ code: copies, output: "5 true x (1, 2.5) 5 true x (1, 2.5)" }, rejects(stringMoves, 'E0382', 4), rejects(vecMoves, 'E0382', 4)] },
      ),
      fb(
        'f',
        3,
        'Fill the blank so the program compiles and prints both greetings and then the count.',
        L('fn main() {', '    let names = vec![String::from("Ann"), String::from("Bo")];', '    for n in ___ {', '        println!("hi {n}");', '    }', '    println!("{} names", names.len());', '}'),
        [['&names', 'names.iter()']],
        'hi Ann\nhi Bo\n2 names',
        ['`for n in names` would move the vector into the loop.', 'Loop over a borrow of the vector.'],
      ),
    ],
  },
];
