// Rust Chapter 0 · First steps (2/3): checks for rust-text-intro, rust-conditionals, rust-loops. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { textSnippet, condSnippet, loopSnippet } from '../steps/ch0b.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// text
const pairShow = L('fn main() {', '    let pair = ("a", 1);', '    println!("{}", pair);', '}');
const cityBad = L('fn main() {', '    let city: String = "Oslo";', '    println!("{city} has {} letters", city.len());', '}');
// conditionals
const countIf = L('fn main() {', '    let items = 3;', '    if items {', '        println!("some");', '    }', '}');
const sizeIf = L('fn main() {', '    let big = true;', '    let size = if big { 10 } else { "small" };', '    println!("{size}");', '}');
const eqBug = L('fn main() {', '    let n = 5;', '    if n = 5 {', '        println!("five");', '    }', '}');
// loops
const countRange = L('fn main() {', '    let mut count = 0;', '    for _ in 2..=5 {', '        count += 1;', '    }', '    println!("{count}");', '}');
const whileBreak = L('fn main() {', '    let mut n = 0;', '    let done = while n < 3 {', '        n += 1;', '        break n * 2;', '    };', '}');
const sumBug = L('fn main() {', '    let mut sum = 0;', '    for n in 1..5 {', '        sum += n;', '    }', '    println!("1 to 5 add up to {sum}");', '}');

export default [
  // ------------------------------------------------------------ rust-text-intro
  {
    concept: 'rust-text-intro',
    lesson: {
      mentalModel:
        'Text in double quotes is a &str, fixed text; a String is text that can grow (String::from, push_str, format!). {} shows a value for people and needs Display; {:?} shows it for programmers; {name}, {:>6} and {:.2} control the look. A char is one character in single quotes; a string is stored in UTF-8, so len() counts bytes and chars().count() counts characters.',
      snippet: textSnippet,
      gotcha: 'A &str cannot grow: push_str on it is E0599, and a literal where a String is expected is E0308. Build text in a String.',
    },
    questions: [
      po('a', 1, 'Formatting instructions follow a colon inside the braces. What does this program show?', main('println!("[{:>4}]", 7);', 'println!("[{:.1}]", 9.87);', 'println!("{:?}", "a");'), ['{:>4} pads on the left to four places.', '{:.1} rounds to one decimal place.']),
      mcq(
        'b',
        2,
        q('Every letter here is a single character, but one of them is stored in two bytes. What does this program show?', main('let word = "naïve";', 'println!("{}", word.len());')),
        ['4', '5', '6', 'It does not compile'],
        2,
        ['len() counts bytes, not letters.', 'ï takes two bytes in UTF-8.'],
        { checks: [{ code: main('let word = "naïve";', 'println!("{}", word.len());'), output: '6' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the value cannot be shown with the plain {} hole. Which error code does it report? (Answer like E0000.)', pairShow),
        ['E0277'],
        'text',
        ['The message says the type does not implement Display.', 'It is the same code as for "trait bound not satisfied".'],
        { checks: [rejects(pairShow, 'E0277', 3)] },
      ),
      po('d', 2, 'format! builds new text. What does this program show?', main('let s = String::from("ab");', 'let t = format!("{s}-{s}");', 'println!("{} {}", t, t.len());'), ['format! builds a new String from the pieces.', 'len() counts the bytes of the whole String.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so it shows how many letters the city has?',
        cityBad,
        [2, 3],
        { line: 2, text: '    let city: String = String::from("Oslo");' },
        'Oslo has 4 letters',
        ['A string literal is a &str; the variable was declared as a String.', 'The conversion goes on the right of the equals sign.'],
      ),
      fb('f', 3, 'Fill the blank so the program shows pi to exactly two decimal places: 3.14.', L('fn main() {', '    println!("{:___}", 3.14159);', '}'), [['.2']], '3.14', ['After the colon you can give the number of decimal places.', 'It starts with a point.']),
      multi(
        'g',
        3,
        'For which of these strings does len() show 4? (Each is used as `println!("{}", text.len())`.)',
        ['"rust"', '"añb"', '"日本"', '"cafe"', '"é!é"'],
        [0, 1, 3],
        ['len() counts bytes. How many bytes does each non-ASCII character take?', '"日本" has two characters, each three bytes.'],
        {
          checks: [
            { code: main('println!("{}", "rust".len());'), output: '4' },
            { code: main('println!("{}", "añb".len());'), output: '4' },
            { code: main('println!("{}", "日本".len());'), output: '6' },
            { code: main('println!("{}", "cafe".len());'), output: '4' },
            { code: main('println!("{}", "é!é".len());'), output: '5' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-conditionals
  {
    concept: 'rust-conditionals',
    lesson: {
      mentalModel:
        'A bool is true or false. Comparisons (< > <= >= == !=) make one; && || ! combine them. if / else if / else runs one branch, and the condition must be a bool: there is no truthiness (E0308). if is an expression: its value is the last line of the chosen branch, both branches need the same kind of value, and a value-producing if needs an else (E0317).',
      snippet: condSnippet,
      gotcha: 'An if used as a value needs an else, or rustc rejects it (E0317); and = stores while == compares.',
    },
    questions: [
      po('a', 1, 'Comparisons make bools and && and || combine them. What does this program show?', main('println!("{}", 10 > 3 && 2 > 5);', 'println!("{}", !(4 == 4) || 1 < 2);'), ['&& needs both sides true.', '!(true) is false; then || needs one true side.']),
      mcq(
        'b',
        2,
        q('A condition must be a bool. Will this program compile? If not, which line is reported?', countIf),
        ['It compiles and shows some', 'Rejected on line 2', 'Rejected on line 3', 'Rejected on line 4'],
        2,
        ['What kind of value does an if condition need?', 'The variable is fine; its use as a condition is not.'],
        { checks: [rejects(countIf, 'E0308', 3)] },
      ),
      po(
        'c',
        2,
        'if is an expression. What does this program show?',
        main('let score = 72;', "let grade = if score >= 90 { 'A' } else if score >= 70 { 'B' } else { 'C' };", 'println!("{grade}");'),
        ['The first condition that is true picks the value.', 'Later conditions are not looked at.'],
      ),
      sa(
        'd',
        2,
        q('rustc rejects this program because the two branches of the if give different kinds of value. Which error code does it report? (Answer like E0000.)', sizeIf),
        ['E0308'],
        'text',
        ['One branch is a number and the other is text.', 'It is the "mismatched types" error.'],
        { checks: [rejects(sizeIf, 'E0308', 3)] },
      ),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows five?',
        eqBug,
        [2, 3],
        { line: 3, text: '    if n == 5 {' },
        'five',
        ['One equals sign stores a value; a condition has to compare.', 'The message says it expected a bool.'],
      ),
      fb('f', 3, 'Fill the blank so that the program shows true for someone aged exactly 18.', L('fn main() {', '    let age = 18;', '    let can_vote = age ___ 18;', '    println!("{can_vote}");', '}'), [['>=']], 'true', ['18 is allowed, so the comparison must include equal.', 'Two characters.']),
      multi(
        'g',
        3,
        'With `let x = 7;` which of these conditions are true? (Each is used as `println!("{}", condition)`.)',
        ['x % 2 == 1', 'x > 5 && x < 7', 'x != 7 || x == 7', '!(x < 10)', 'x >= 7'],
        [0, 2, 4],
        ['Evaluate each side separately, then combine.', 'One of them is true whatever x is.'],
        {
          checks: ['x % 2 == 1', 'x > 5 && x < 7', 'x != 7 || x == 7', '!(x < 10)', 'x >= 7'].map((c, i) => ({ code: main('let x = 7;', `println!("{}", ${c});`), output: [0, 2, 4].includes(i) ? 'true' : 'false' })),
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-loops
  {
    concept: 'rust-loops',
    lesson: {
      mentalModel:
        'for i in a..b repeats for a up to but not including b, and a..=b includes b. while repeats while its condition holds, loop repeats until break, and break value hands a result out of a loop (only loop, E0571 otherwise). continue skips to the next round; break leaves the innermost loop, or a labelled one with break \'label. A wrong end (.. versus ..=) is a valid program that gives a wrong answer.',
      snippet: loopSnippet,
      gotcha: '`1..5` stops before 5: an off-by-one gives no warning because the program is valid.',
    },
    questions: [
      po('a', 1, 'Each round multiplies the loop value. What does this program show?', main('for i in 0..3 {', '    println!("{}", i * 2);', '}'), ['The range 0..3 gives 0, 1 and 2.', 'Three rounds, three lines.']),
      mcq(
        'b',
        2,
        q('How many times does the body of this loop run?', countRange),
        ['4', '3', '5', '6'],
        0,
        ['List the values the range gives: does it include the end?', 'The variable `_` just ignores the value.'],
        { checks: [{ code: countRange, output: '4' }] },
      ),
      po(
        'c',
        2,
        'continue skips the rest of a round. What does this program show?',
        main('for n in 1..=5 {', '    if n % 2 == 0 {', '        continue;', '    }', '    println!("{n}");', '}'),
        ['Even numbers jump to the next round before printing.', 'The range includes 5.'],
      ),
      sa(
        'd',
        2,
        q('rustc rejects this program because only one kind of loop may break with a value. Which error code does it report? (Answer like E0000.)', whileBreak),
        ['E0571'],
        'text',
        ['The loop is a while loop.', 'The break statement is the one with a value.'],
        { checks: [rejects(whileBreak, 'E0571', 5)] },
      ),
      fix(
        'e',
        3,
        'This program should add up the numbers from 1 to 5 (15) but shows another total. Which one line should change?',
        sumBug,
        [3, 4],
        { line: 3, text: '    for n in 1..=5 {' },
        '1 to 5 add up to 15',
        ['Which values does the range give?', 'The fix is in the range, not the addition.'],
      ),
      fb('f', 3, 'Fill the blank so the loop ends when count reaches 3 and hands out double the count.', L('fn main() {', '    let mut count = 0;', '    let r = loop {', '        count += 1;', '        if count == 3 {', '            ___ count * 2;', '        }', '    };', '    println!("{r}");', '}'), [['break']], '6', ['The loop must end here, carrying a value.', 'One word.']),
      po(
        'g',
        3,
        'A label lets break leave the outer loop. What does this program show?',
        L('fn main() {', "    'outer: for i in 1..4 {", '        for j in 1..4 {', '            if i * j == 4 {', '                println!("{i} {j}");', "                break 'outer;", '            }', '        }', '    }', '}'),
        ['Find the first pair, in loop order, whose product is 4.', 'After the break nothing else runs.'],
      ),
    ],
  },
];
