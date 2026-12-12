// Rust Chapter 0 · First steps (1/3): checks for rust-hello, rust-variables, rust-numbers. Keys come from real builds: predict_output
// keys are filled by the build (src/keys.json); every other key is tied to a program rustc compiles (and runs), or rejects with the stated
// code and line. Compile-error questions never ask for message text.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { helloSnippet, variablesSnippet, numbersSnippet } from '../steps/ch0a.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// hello
const missingSemi = L('fn main() {', '    let a = 4;', '    let b = 6', '    println!("{}", a + b);', '}');
const typoName = L('fn main() {', '    let price = 4;', '    println!("{}", prise);', '}');
const startMiddle = L('fn main() {', '    println!("Start");', '    println!("Middle")', '    println!("End");', '}');
const semiTail = { contains: 'expected `;`' };
// variables
const bonusCode = L('fn main() {', '    let total = 10;', '    let bonus = 5;', '    total = total + bonus;', '    println!("{total}");', '}');
const widthCode = L('fn main() {', '    let width: i32;', '    let height = 3;', '    println!("{}", width * height);', '}');
// numbers
const mixedMul = L('fn main() {', '    let tickets: i32 = 3;', '    let price = 4.5;', '    println!("{}", tickets * price);', '}');
const addFn = (a, b) => L('fn add(a: u8, b: u8) -> u8 {', '    a + b', '}', '', 'fn main() {', `    println!("{}", add(${a}, ${b}));`, '}');
const wrapRelease = addFn(250, 10);

export default [
  // ------------------------------------------------------------ rust-hello
  {
    concept: 'rust-hello',
    lesson: {
      mentalModel:
        'A program is a list of instructions in a text file (source code). The compiler, rustc, translates it into an executable before anything runs; cargo run does both steps. A Rust program starts at fn main, each statement ends in a semicolon, println! shows a line of text and each {} in the text is filled by the next value. rustc checks every name and every statement first, and its error message gives a code, the position (-->) and often a help line.',
      snippet: helloSnippet,
      gotcha: 'println without the ! is a different thing and fails to build (E0423); a missing semicolon is reported at the end of the line before the next statement.',
    },
    questions: [
      po('a', 1, 'Each println! shows one line, in order. What does this program show?', main('println!("a");', 'println!("{}", 10 - 4);', 'println!("b {}", 2 * 3);'), ['Each {} is replaced by the value after the comma.', 'The sum or product is worked out before it is shown.']),
      mcq(
        'b',
        1,
        'What does the compiler (rustc) do?',
        ['It runs the program line by line while you watch', 'It only checks the spelling of comments', 'It saves the output of the program to a file', 'It translates the source code into an executable and checks it, before the program runs'],
        3,
        ['The compiler works before the program runs, not during.', 'Its result is a file the computer can run.'],
        { reasoning: 'The Rust Book (ch. 1.2): rustc compiles a source file into an executable (ahead-of-time compilation); it is a separate step from running the result.' },
      ),
      mcq(
        'c',
        2,
        q('The compiler cannot tell where one statement ends and the next begins. On which line does it report the error?', missingSemi),
        ['Line 3, where b is created', 'Line 2, where a is created', 'Line 4, where the sum is shown', 'None: it compiles and shows 10'],
        0,
        ['Look for the statement that does not end in a semicolon.', 'rustc points at the end of the unfinished line.'],
        { checks: [{ code: missingSemi, error: { ...semiTail, line: 3 } }] },
      ),
      sa(
        'd',
        2,
        q('rustc rejects this program because it uses a name that does not exist. Which error code does it report? (Answer like E0000.)', typoName),
        ['E0425'],
        'text',
        ['The name in the message is the one that was never created.', 'The code is in square brackets right after the word error.'],
        { checks: [rejects(typoName, 'E0425', 3)] },
      ),
      fix(
        'e',
        3,
        'rustc rejects this program. Which one line should change so that it shows Start, Middle and End on separate lines?',
        startMiddle,
        [3, 4],
        { line: 3, text: '    println!("Middle");' },
        'Start\nMiddle\nEnd',
        ['The message says what rustc expected to see.', 'The statement that ends too early is the one before the line rustc complains about.'],
      ),
      fb('f', 3, 'Fill the blanks so the program compiles and shows the line Total: 9.', L('___ main() {', '    println!("Total: ___", 4 + 5);', '}'), [['fn'], ['{}']], 'Total: 9', ['The first blank is the keyword that starts a function.', 'A hole in the text is written with curly braces.']),
    ],
  },

  // ------------------------------------------------------------ rust-variables
  {
    concept: 'rust-variables',
    lesson: {
      mentalModel:
        'A variable is a name attached to a value with let. Variables are fixed by default: assign to one a second time and rustc refuses (E0384) unless it was declared with let mut. Writing let again with the same name shadows: it creates a new variable (it can even have another type) and hides the old one. A variable must have a value before it is read (E0381), and one that is never used earns the unused_variables warning, which does not stop the build.',
      snippet: variablesSnippet,
      gotcha: 'Reading a variable that was declared but never given a value is a compile error (E0381), not a leftover value.',
    },
    questions: [
      po('a', 1, 'What does this program show?', main('let mut n = 1;', 'n = n + 1;', 'n = n * 3;', 'println!("{n}");'), ['Follow n line by line; mut allows the changes.', 'Each assignment replaces the previous value.']),
      mcq(
        'b',
        2,
        q('Will this program compile? If not, on which line does rustc report the error?', bonusCode),
        ['It compiles and shows 15', 'Rejected on line 2', 'Rejected on line 4', 'It compiles but panics when run'],
        2,
        ['Which variables were declared without mut?', 'rustc reports the second assignment, not the declaration.'],
        { checks: [rejects(bonusCode, 'E0384', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program. Which error code does it report? (Answer like E0000.)', widthCode),
        ['E0381'],
        'text',
        ['A variable is read on line 4. Did it ever get a value?', 'It is not E0384: nothing was assigned twice.'],
        { checks: [rejects(widthCode, 'E0381', 4)] },
      ),
      po(
        'd',
        3,
        'Shadowing inside a block lasts only until the closing brace. What does this program show?',
        L('fn main() {', '    let x = 1;', '    {', '        let x = x + 10;', '        println!("{x}");', '    }', '    println!("{x}");', '}'),
        ['The inner x is a different variable that hides the outer one only inside the braces.', 'After the closing brace the outer x is visible again.'],
      ),
      fix(
        'e',
        3,
        'rustc rejects this program (E0384). Which one line should change so that it shows how many lives are left?',
        L('fn main() {', '    let lives = 3;', '    lives = lives - 1;', '    println!("{lives} lives left");', '}'),
        [2, 3],
        { line: 2, text: '    let mut lives = 3;' },
        '2 lives left',
        ['A variable that changes later must say so where it is created.', 'The usual fix is in the declaration, not in the assignment.'],
      ),
      multi(
        'f',
        3,
        'rustc is given each snippet below inside fn main(). Which snippets does it refuse to compile?',
        ['let a = 1; a = 2; println!("{a}");', 'let mut a = 1; a += 1; println!("{a}");', 'let a = 1; let a = a + 1; println!("{a}");', 'let a; a = 5; println!("{a}");', 'let a: i32; println!("{a}");'],
        [0, 4],
        ['Giving a variable its first value later is allowed.', 'Two failures: changing a fixed value, and reading with no value at all.'],
        {
          checks: [
            rejects(main('let a = 1;', 'a = 2;', 'println!("{a}");'), 'E0384', 3),
            { code: main('let mut a = 1;', 'a += 1;', 'println!("{a}");'), output: '2' },
            { code: main('let a = 1;', 'let a = a + 1;', 'println!("{a}");'), output: '2' },
            { code: main('let a;', 'a = 5;', 'println!("{a}");'), output: '5' },
            rejects(main('let a: i32;', 'println!("{a}");'), 'E0381', 3),
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-numbers
  {
    concept: 'rust-numbers',
    lesson: {
      mentalModel:
        'Numbers have kinds: whole numbers (i32 by default, u8, i64, usize...) and decimals (f64). / on whole numbers drops the fraction and % gives the remainder. Kinds never mix by themselves (E0277 in arithmetic, E0308 in assignments): convert on purpose with as, remembering that a cast to a smaller type keeps only the bits that fit. Overflow panics in a debug build and wraps in a release build; checked_add, wrapping_add and saturating_add choose the behaviour.',
      snippet: numbersSnippet,
      gotcha: 'Adding 10 to a u8 holding 250 panics in a debug build ("attempt to add with overflow") but quietly gives 4 in a release build.',
    },
    questions: [
      po('a', 1, 'Whole numbers and decimals divide differently. What does this program show?', main('println!("{}", 20 / 6);', 'println!("{}", 20 % 6);', 'println!("{}", 20.0 / 8.0);'), ['Whole numbers drop the fraction; the decimal division keeps it.', '% is the remainder of the division.']),
      mcq(
        'b',
        2,
        q('rustc refuses to compile this program. Which line does it report?', mixedMul),
        ['Line 2', 'Line 3', 'Line 4', 'None: it compiles and shows 13.5'],
        2,
        ['The error is where the two kinds meet.', 'Declaring each variable is fine on its own.'],
        { checks: [rejects(mixedMul, 'E0277', 4)] },
      ),
      sa(
        'c',
        2,
        'A u8 holds whole numbers from 0 up to its maximum, 255. How many different values can a u8 hold? Answer with the number.',
        ['256'],
        'number',
        ['Count 0 as a value too.', 'If the maximum were 3, the values would be 0, 1, 2 and 3.'],
        { checks: [{ code: main('println!("{}", u8::MAX as u32 + 1);'), output: '256' }] },
      ),
      fb('d', 2, 'Fill the blank so the program converts the whole number to a decimal and shows 3.5.', L('fn main() {', '    let n = 7;', '    println!("{}", n as ___ / 2.0);', '}'), [['f64']], '3.5', ['The other operand, 2.0, is a decimal.', 'Use the default decimal type, the one that 2.0 already has.']),
      mcq(
        'e',
        3,
        q('This program is built with cargo run --release, which turns the overflow check off. What does it show?', wrapRelease),
        ['260', '255', 'It panics', '4'],
        3,
        ['Release builds wrap around instead of panicking.', 'A u8 holds 256 different values.'],
        { checks: [{ code: wrapRelease, profile: 'release', output: '4' }] },
      ),
      po('f', 3, 'Casts convert on purpose and may lose information. What does this program show?', main('println!("{}", 3.99_f64 as i32);', 'println!("{}", (300_i32 as u8) + 1);', 'println!("{}", 7_i32 as f64 / 2.0);'), ['A decimal cast to a whole number drops the fraction.', 'A u8 only keeps the bits that fit in it.']),
      multi(
        'g',
        3,
        'Each choice is an expression shown with println!("{}", ...). For which does the program show exactly 2?',
        ['7 / 3', '8 % 3', '5.0 / 2.0', '2.0 * 1.0', '4.0 / 8.0'],
        [0, 1, 3],
        ['Whole-number division drops the fraction.', 'A decimal whose fraction is zero is shown without a point.'],
        {
          checks: [
            { code: main('println!("{}", 7 / 3);'), output: '2' },
            { code: main('println!("{}", 8 % 3);'), output: '2' },
            { code: main('println!("{}", 5.0 / 2.0);'), output: '2.5' },
            { code: main('println!("{}", 2.0 * 1.0);'), output: '2' },
            { code: main('println!("{}", 4.0 / 8.0);'), output: '0.5' },
          ],
        },
      ),
    ],
  },
];
