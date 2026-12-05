// Rust Chapter 0 · First steps (2/3): rust-text-intro, rust-conditionals, rust-loops. Facts follow the Rust Book ch. 3.5 and 3.6, the
// std docs for str, String and fmt, and the error index (E0277, E0308, E0317, E0599, E0571).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-text-intro': [
    book('ch08-02-strings.html', 'Storing UTF-8 encoded text with strings'),
    std('std/fmt/index.html', 'the fmt module (formatting)'),
    errorCode('E0277', 'a trait bound is not satisfied'),
  ],
  'rust-conditionals': [
    book('ch03-05-control-flow.html', 'Control flow'),
    errorCode('E0308', 'mismatched types'),
    errorCode('E0317', 'if without else used as a value'),
  ],
  'rust-loops': [
    book('ch03-05-control-flow.html', 'Control flow (loops)'),
    reference_loops(),
    errorCode('E0571', 'break with a value from a for or while loop'),
  ],
};
function reference_loops() {
  return { title: 'The Rust Reference: Loops and other breakable expressions', url: 'https://doc.rust-lang.org/reference/expressions/loop-expr.html' };
}

// ---------------------------------------------------------------- rust-text-intro
export const textSnippet = L(
  'fn main() {',
  '    let name = "Ada";',
  '    let mut greeting = String::from("Hello, ");',
  '    greeting.push_str(name);',
  '    println!("{greeting}!");',
  '    println!("{:>6}|{:.2}", 42, 3.14159);',
  '    println!("{:?} {}", "hi", \'x\');',
  '}',
);
const textBytes = L('fn main() {', '    let word = "héllo";', '    println!("{} {}", word.len(), word.chars().count());', '    println!("{}", \'é\'.len_utf8());', '    println!("{}", std::mem::size_of::<char>());', '}');
const textNoDisplay = L('fn main() {', '    let list = [1, 2, 3];', '    println!("{}", list);', '}');
const textGrow = L('fn main() {', '    let mut s = "hi";', '    s.push_str("!");', '    println!("{s}");', '}');

// ---------------------------------------------------------------- rust-conditionals
export const condSnippet = L(
  'fn main() {',
  '    let temp = 31;',
  '    let hot = temp > 30;',
  '    let label = if hot { "hot" } else if temp > 15 { "mild" } else { "cold" };',
  '    println!("{temp} is {label}");',
  '    println!("{}", temp > 20 && !hot);',
  '}',
);
const condTruthy = L('fn main() {', '    let count = 1;', '    if count {', '        println!("some");', '    }', '}');
const condNoElse = L('fn main() {', '    let n = 4;', '    let word = if n > 3 { "big" };', '    println!("{word}");', '}');

// ---------------------------------------------------------------- rust-loops
export const loopSnippet = L(
  'fn main() {',
  '    let mut total = 0;',
  '    for i in 1..=4 {',
  '        total += i;',
  '    }',
  '    let mut n = 3;',
  '    while n > 0 {',
  '        n -= 1;',
  '    }',
  '    let found = loop {',
  '        n += 5;',
  '        if n > 12 {',
  '            break n;',
  '        }',
  '    };',
  '    println!("{total} {n} {found}");',
  '}',
);
const loopRanges = L(
  'fn main() {',
  '    let mut a = 0;',
  '    for i in 1..4 {',
  '        a += i;',
  '    }',
  '    let mut b = 0;',
  '    for i in 1..=4 {',
  '        b += i;',
  '    }',
  '    println!("{a} {b}");',
  '}',
);
const loopLabel = L(
  'fn main() {',
  '    for i in 1..4 {',
  '        if i == 2 {',
  '            continue;',
  '        }',
  '        for j in 1..4 {',
  '            if j == 3 {',
  '                break;',
  '            }',
  '            println!("{i}{j}");',
  '        }',
  '    }',
  '}',
);
const loopBreakVal = L('fn main() {', '    let mut n = 0;', '    let x = while n < 3 {', '        n += 1;', '        break n;', '    };', '}');
const loopOff = L('fn main() {', '    let mut sum = 0;', '    for day in 1..5 {', '        sum += day;', '    }', '    println!("days 1 to 5 add up to {sum}");', '}');

export default {
  // ------------------------------------------------------------ rust-text-intro
  'rust-text-intro': [
    guess(
      'A guess first. What do these two lines show?',
      L('fn main() {', '    println!("{}", "hi");', '    println!("{:?}", "hi");', '}'),
      ['hi and hi', 'hi and "hi" (with the quotes)', '"hi" and hi', 'An error: a word cannot be shown twice'],
      1,
      '`{}` shows a value the way a person would read it, and `{:?}` (called Debug) shows it the way a programmer would write it, so text keeps its quotes.',
      'hi\n"hi"',
    ),
    explain(
      'Text in quotes: &str, and String',
      'Text in double quotes, like `"Ada"`, is a string literal. Its type is `&str` (read "string slice"): a fixed piece of text stored inside the program, which cannot grow. When you need text you can build or change, use a `String`: `String::from("Hello, ")` makes one, and `push_str` adds more text to its end. A String must be declared `mut` to change. `&str` and `String` are different types, which is a common first surprise.',
      L('fn main() {', '    let fixed = "Ada";', '    let mut grow = String::from("Hello, ");', '    grow.push_str(fixed);', '    println!("{grow}");', '}'),
      'Hello, Ada',
    ),
    explain(
      'Formatting holes',
      'A `{}` hole can take a name from your variables: `{name}` shows the variable `name`. After a colon you can add instructions: `{:>6}` pads to 6 characters, right-aligned; `{:.2}` shows 2 decimal places; `{:?}` shows the programmer\'s view (quotes around text). `format!` works like println! but gives back a String instead of showing it, so you can store the text.',
      L('fn main() {', '    let item = "tea";', '    let cost = 2.5;', '    let line = format!("{item:>5}|{cost:.2}");', '    println!("{line}");', '    println!("{:?}", item);', '}'),
      '  tea|2.50\n"tea"',
    ),
    explain(
      'char, and length in bytes',
      'A single character in single quotes, like `\'x\'`, is a `char`. A char can be any letter, digit or symbol from any alphabet, so it is 4 bytes wide. Text in a string is stored in a compact form called UTF-8, where common letters take one byte and others take more: `é` takes two. So `len()` counts bytes, not letters; to count letters use `chars().count()`. Bytes versus characters is the most common surprise with text.',
      textBytes,
      '6 5\n2\n4',
    ),
    explainCE(
      'Not everything can be shown with {}',
      'The plain `{}` hole needs the value to know how to show itself to a person (the trait `Display`). Numbers, text, chars and bools do; a list in square brackets does not, because there is no single obvious way to show it. rustc says so with E0277 ("doesn\'t implement `Display`"). The help line points to `{:?}`, which works for most built-in types.',
      textNoDisplay,
      { code: 'E0277', line: 3 },
    ),
    watch(
      'Follow the snippet. `greeting` starts as "Hello, " and `push_str(name)` adds Ada to its end, so line 5 shows Hello, Ada followed by the ! in the text. `{:>6}` right-aligns 42 in six places (four spaces first); `{:.2}` rounds 3.14159 to 3.14. Last, `{:?}` shows "hi" with its quotes and `{}` shows the char x without any.',
      'Hello, Ada!\n    42|3.14\n"hi" x',
    ),
    gotcha(
      'A `&str` is fixed text: it has no `push_str`. Declaring the variable `mut` does not help, because mut lets you point the name at a different &str, not grow the text. rustc says no method named push_str exists for `&str` (E0599). Build text in a String.',
      textGrow,
      undefined,
      { code: 'E0599', line: 3 },
    ),
    recap(
      '"text" is a &str, fixed; String::from builds a String that can grow with push_str.',
      '{} shows a value for people, {:?} for programmers; {name}, {:>6} and {:.2} control the look; format! makes a String.',
      'A char is one character in single quotes; len() counts bytes, chars().count() counts characters.',
      'Using {} on a value without Display is error E0277; use {:?}.',
    ),
  ],

  // ------------------------------------------------------------ rust-conditionals
  'rust-conditionals': [
    guess(
      'A guess first. What does this program show?',
      L('fn main() {', '    let n = 7;', '    if n % 2 == 0 {', '        println!("even");', '    } else {', '        println!("odd");', '    }', '}'),
      ['even', 'odd', 'even and odd', 'Nothing'],
      1,
      '7 divided by 2 leaves a remainder of 1, so `n % 2 == 0` is false and the else branch runs. An `if` runs one branch, chosen by a condition that is true or false.',
      'odd',
    ),
    explain(
      'bool and comparisons',
      'A `bool` is a value that is either `true` or `false`. Comparing two values makes one: `<`, `>`, `<=`, `>=`, `==` (equal) and `!=` (not equal). Note `==` has two equals signs: a single `=` stores a value, as in `let`. A comparison needs both sides to be the same kind of value, so you cannot compare a number to text.',
      L('fn main() {', '    println!("{} {}", 3 < 5, 3 == 4);', '    println!("{}", 3 != 4);', '    let adult = 20 >= 18;', '    println!("{adult}");', '}'),
      'true false\ntrue\ntrue',
    ),
    explain(
      'and, or, not',
      'Combine bools with `&&` (and: both must be true), `||` (or: at least one) and `!` (not: flips it). `&&` and `||` stop early: if the left side already decides the answer, the right side is not looked at. Use parentheses when unsure about order: `!` binds tightest, then `&&`, then `||`.',
      L('fn main() {', '    let age = 20;', '    let student = false;', '    println!("{}", age >= 18 && student);', '    println!("{}", age >= 18 || student);', '    println!("{}", !student);', '    println!("{}", (age < 10 || age > 60) && !student);', '}'),
      'false\ntrue\ntrue\nfalse',
    ),
    explain(
      'if is an expression',
      'The condition after `if` must be a bool, written without parentheses, followed by a block in curly braces. Branches are tried top to bottom: `else if` adds more, `else` catches the rest. In Rust `if` is an expression, which means it produces a value: the value of the last line of the chosen block. Put the whole `if` on the right of a `let` to pick a value. Both branches must produce the same kind of value, and when the block\'s last line has no semicolon it is that value.',
      L('fn main() {', '    let score = 85;', '    let grade = if score >= 90 {', '        "A"', '    } else if score >= 80 {', '        "B"', '    } else {', '        "C"', '    };', '    println!("{grade}");', '}'),
      'B',
    ),
    explainCE(
      'No truthiness: the condition must be a bool',
      'Some languages treat 1 or non-empty text as "true". Rust does not: the condition after `if` must be a `bool`, so `if count` with a number is rejected with E0308, "expected `bool`, found integer". Say what you mean: `if count > 0`. This removes a whole class of mistakes where a number sneaks into a condition.',
      condTruthy,
      { code: 'E0308', line: 3 },
    ),
    watch(
      'Follow the snippet. temp is 31, so `temp > 30` is true and hot is true. The if/else-if chain checks hot first, so label becomes "hot" (the other branches are never looked at). The last line asks for `temp > 20 && !hot`: the left side is true, but `!hot` is false, so the answer is false.',
      '31 is hot\nfalse',
    ),
    gotcha(
      'An `if` used as a value needs an `else`: without one, what would the value be when the condition is false? rustc rejects `let word = if n > 3 { "big" };` with E0317, "`if` may be missing an `else` clause". Add an else with the same kind of value.',
      condNoElse,
      undefined,
      { code: 'E0317', line: 3 },
    ),
    recap(
      'A bool is true or false; compare with < > <= >= == !=, and remember == is not =.',
      '&& (and), || (or) and ! (not) combine bools.',
      'if / else if / else picks a branch; the condition must be a bool (E0308 otherwise).',
      'if is an expression: its value is the last line of the branch chosen, and both branches need the same kind of value.',
    ),
  ],

  // ------------------------------------------------------------ rust-loops
  'rust-loops': [
    guess(
      'A guess first. What does this program show?',
      L('fn main() {', '    for i in 0..3 {', '        println!("{i}");', '    }', '}'),
      ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3'],
      1,
      'A range `0..3` starts at 0 and stops before 3, so the loop runs three times with i being 0, 1 and 2. The end of a `..` range is not included.',
      '0\n1\n2',
    ),
    explain(
      'for and ranges',
      '`for i in 1..4` repeats a block once for each value in the range, giving i that value each time. `1..4` stops before 4 (1, 2, 3). Write `1..=4` to include the end (1, 2, 3, 4). Getting the end wrong by one is the most common loop bug, so always ask: does the last value count? Inside the loop, `a += i;` is short for `a = a + i;` (and `-=` subtracts).',
      loopRanges,
      '6 10',
    ),
    explain(
      'while and loop',
      '`while condition { ... }` repeats while the condition is true, checking before every round. `loop { ... }` repeats forever until the code inside says `break`. A `loop` can hand a value out: `break n;` ends the loop and gives n as the value of the whole loop, so `let found = loop { ... break n; };` works. A loop whose stop condition can never become true never ends; the program just hangs.',
      L('fn main() {', '    let mut count = 3;', '    while count > 0 {', '        count -= 1;', '    }', '    let r = loop {', '        count += 4;', '        if count > 10 {', '            break count;', '        }', '    };', '    println!("{count} {r}");', '}'),
      '12 12',
    ),
    explain(
      'continue, break and labels',
      '`continue` skips the rest of this round and starts the next; `break` leaves the loop. When loops are nested, both only affect the innermost loop, unless you give the outer loop a label such as `\'outer: for ...` and write `break \'outer;`. In the example the outer loop skips i = 2, and the inner loop leaves when j reaches 3.',
      loopLabel,
      '11\n12\n31\n32',
    ),
    explainCE(
      'Only loop can break with a value',
      'The value form `break n;` only exists for `loop`, because `for` and `while` may finish without ever reaching a break, so there would be no value. rustc rejects it with E0571. If you need a result, use `loop`, or store it in a `mut` variable declared before the loop.',
      loopBreakVal,
      { code: 'E0571', line: 5 },
    ),
    watch(
      'Follow the snippet. The for loop adds 1+2+3+4 to total, giving 10, because `1..=4` includes 4. The while loop takes n from 3 down to 0. Then `loop` adds 5 each round: n becomes 5, 10, then 15, which is over 12, so `break n` ends the loop with the value 15. Line 16 shows all three.',
      '10 15 15',
    ),
    gotcha(
      'This program should add up the days 1 to 5, but the loop is `1..5`, which stops before 5. It shows 10 instead of 15, and nothing warns you, because the program is valid; it just does not mean what you meant. When a count is off by one, check `..` against `..=` first.',
      loopOff,
      'days 1 to 5 add up to 10',
    ),
    recap(
      'for i in a..b runs for a up to but not including b; a..=b includes b.',
      'while repeats while a condition holds; loop repeats until break, and break value hands a result out of a loop.',
      'continue skips to the next round; break leaves the innermost loop, or a labelled one with break \'label.',
      'A wrong end of a range (.. versus ..=) is a valid program that gives a wrong answer.',
    ),
  ],
};
