// Rust Chapter 0 · First steps (3/3): rust-functions, rust-collections-intro, rust-input. Facts follow the Rust Book ch. 3.3, 3.4,
// 8.1 and 2 (guessing game), the std docs for Vec, slice::get and io::stdin, and the error index (E0308, E0061, E0596, E0284).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-functions': [
    book('ch03-03-how-functions-work.html', 'Functions'),
    errorCode('E0061', 'wrong number of arguments'),
    errorCode('E0308', 'mismatched types'),
  ],
  'rust-collections-intro': [
    book('ch03-02-data-types.html', 'Data types (arrays and tuples)'),
    book('ch08-01-vectors.html', 'Storing lists of values with vectors'),
    errorCode('E0596', 'borrowing as mutable from an immutable binding'),
  ],
  'rust-input': [
    book('ch02-00-guessing-game-tutorial.html', 'Programming a guessing game (reading input)'),
    std('std/io/struct.Stdin.html', 'io::Stdin'),
    std('std/primitive.str.html#method.parse', 'str::parse'),
    errorCode('E0284', 'type annotations needed'),
  ],
};

// ---------------------------------------------------------------- rust-functions
export const functionsSnippet = L(
  'fn area(width: i32, height: i32) -> i32 {',
  '    width * height',
  '}',
  '',
  'fn greet(name: &str) {',
  '    println!("Hello, {name}!");',
  '}',
  '',
  'fn main() {',
  '    greet("Ada");',
  '    let a = area(3, 4);',
  '    println!("{a}");',
  '}',
);
const fnSemi = L('fn double(n: i32) -> i32 {', '    n * 2;', '}', '', 'fn main() {', '    println!("{}", double(4));', '}');
const fnArgs = L('fn area(width: i32, height: i32) -> i32 {', '    width * height', '}', '', 'fn main() {', '    println!("{}", area(3));', '}');

// ---------------------------------------------------------------- rust-collections-intro
export const collectionsSnippet = L(
  'fn main() {',
  '    let days = [31, 28, 31];',
  '    let mut scores = Vec::new();',
  '    scores.push(90);',
  '    scores.push(75);',
  '    let pair = ("Ada", 36);',
  '    for s in &scores {',
  '        println!("{s}");',
  '    }',
  '    println!("{} {} {}", days[1], scores.len(), pair.0);',
  '    println!("{:?} {:?}", scores.get(1), scores.get(5));',
  '}',
);
const colPanic = L('fn main() {', '    let v = vec![10, 20, 30];', '    println!("start");', '    println!("{}", v[3]);', '}');
const colNoMut = L('fn main() {', '    let v = Vec::new();', '    v.push(1);', '    println!("{}", v.len());', '}');

// ---------------------------------------------------------------- rust-input
export const inputSnippet = L(
  'use std::io;',
  '',
  'fn main() {',
  '    let mut line = String::new();',
  '    io::stdin().read_line(&mut line).unwrap();',
  '    let n: i32 = line.trim().parse().unwrap();',
  '    println!("double: {}", n * 2);',
  '}',
);
const inLines = L(
  'use std::io;',
  '',
  'fn main() {',
  '    let mut sum = 0;',
  '    for line in io::stdin().lines() {',
  '        let line = line.unwrap();',
  '        for word in line.split_whitespace() {',
  '            sum += word.parse::<i32>().unwrap();',
  '        }',
  '    }',
  '    println!("sum: {sum}");',
  '}',
);
const inNoType = L('fn main() {', '    let n = "5".parse().unwrap();', '    println!("{n}");', '}');
const inNoMut = L('use std::io;', '', 'fn main() {', '    let mut line = String::new();', '    io::stdin().read_line(&line).unwrap();', '    println!("{line}");', '}');

export default {
  // ------------------------------------------------------------ rust-functions
  'rust-functions': [
    guess(
      'A guess first. What does this program show?',
      L('fn double(n: i32) -> i32 {', '    n * 2', '}', '', 'fn main() {', '    println!("{}", double(double(3)));', '}'),
      ['6', '12', '9', '33'],
      1,
      'The inner call is worked out first: double(3) is 6, and that 6 is handed to the outer double, which gives 12. A function call is replaced by the value it returns.',
      '12',
    ),
    explain(
      'Defining and calling a function',
      'A function is a named, reusable piece of code. `fn area(width: i32, height: i32) -> i32 { ... }` has a name, parameters in parentheses (each with its name, a colon and its type: Rust always wants the types written here) and, after the arrow `->`, the type of the value it gives back. You call it by name with arguments: `area(3, 4)`. The call is replaced by the value the function returns. A function with no `->` returns nothing useful.',
      functionsSnippet,
      'Hello, Ada!\n12',
    ),
    explain(
      'The last expression is the return value',
      'In Rust the last expression of a function body, written without a semicolon, is its return value: `width * height` above. To leave early, write `return value;` anywhere inside. A `&str` parameter, like `name`, accepts a piece of quoted text. Functions can call other functions, and the order in which you write them does not matter, as long as they are in the same file.',
      L('fn clamp(n: i32) -> i32 {', '    if n > 10 {', '        return 10;', '    }', '    n', '}', '', 'fn main() {', '    println!("{} {}", clamp(4), clamp(40));', '}'),
      '4 10',
    ),
    explainCE(
      'One semicolon changes the meaning',
      'Adding a semicolon to a line turns an expression (which has a value) into a statement (which does not). So `n * 2;` computes a value and throws it away, and the function body ends with no value, which Rust calls the unit value `()`. But the signature promises an i32: E0308, "mismatched types", expected `i32`, found `()`. The message even points at the semicolon with a `help` line.',
      fnSemi,
      { code: 'E0308', line: 1 },
    ),
    explain(
      'Blocks are expressions; unit is "nothing"',
      'A block in curly braces is itself an expression whose value is its last line. The value of a block that ends with a statement is `()`, the unit value: Rust\'s way of saying "nothing". Every function without `->` returns `()`, and `{:?}` shows it as `()`.',
      L('fn main() {', '    let x = {', '        let a = 2;', '        a * 3', '    };', '    let y = {', '        println!("inside");', '    };', '    println!("{x} {:?}", y);', '}'),
      'inside\n6 ()',
    ),
    watch(
      'Follow the snippet. main starts first and calls greet("Ada"): the text Ada is bound to the parameter name, and greet shows its line. It has no return value. Then area(3, 4) runs with width 3 and height 4; its last line, with no semicolon, is the result 12, which main stores in a and shows.',
      'Hello, Ada!\n12',
    ),
    gotcha(
      'A function must be called with exactly as many arguments as it has parameters, of the right types. Calling area with one argument is rejected with E0061 ("this function takes 2 arguments but 1 argument was supplied"). The message shows the signature so you can see what is missing.',
      fnArgs,
      undefined,
      { code: 'E0061', line: 6 },
    ),
    recap(
      'fn name(param: Type) -> ReturnType { body }; call it with name(arguments).',
      'The last expression, with no semicolon, is the return value; return gives it early.',
      'A semicolon turns an expression into a statement: a stray one makes the function return () and fails with E0308.',
      'Arguments must match the parameters in number (E0061) and in type.',
    ),
  ],

  // ------------------------------------------------------------ rust-collections-intro
  'rust-collections-intro': [
    guess(
      'A guess first. This vector has three items. What happens when the program runs?',
      L('fn main() {', '    let v = vec![10, 20, 30];', '    println!("start");', '    println!("{}", v[3]);', '}'),
      ['It shows start and then 30', 'It shows start and then 0', 'It shows start and then stops with a panic', 'rustc refuses to compile it'],
      2,
      'Items are numbered from 0, so a vector of three has items 0, 1 and 2, and v[3] is past the end. Rust never reads memory outside a list: the program panics (stops) at run time, after "start" was already shown.',
      'start',
      { panic: 'index out of bounds' },
    ),
    explain(
      'Arrays and vectors',
      'An array holds several values of one type in a fixed size: `[31, 28, 31]` has type `[i32; 3]` and can never grow. A vector, `Vec`, is a list that can grow: `Vec::new()` makes an empty one, `push` adds to the end, `len()` counts, and `vec![1, 2, 3]` makes one with values. Items are numbered from 0, so `days[1]` is the second. Changing a vector needs `mut`.',
      L('fn main() {', '    let days = [31, 28, 31];', '    let mut scores = vec![90];', '    scores.push(75);', '    println!("{} {}", days[1], days.len());', '    println!("{} {}", scores[1], scores.len());', '}'),
      '28 3\n75 2',
    ),
    explain(
      'Going through every item',
      'To visit each item use `for item in &list`: the `&` means "look at the items without taking the list away" (the next chapter explains why that matters). Each round, `item` is one value. `get(i)` is a safe way to read item i: it returns `Some(value)` when item i exists and `None` when it does not, so you can handle the missing case instead of panicking.',
      L('fn main() {', '    let names = vec!["Ann", "Bo"];', '    for n in &names {', '        println!("hi {n}");', '    }', '    println!("{:?}", names.get(1));', '    println!("{:?}", names.get(2));', '}'),
      'hi Ann\nhi Bo\nSome("Bo")\nNone',
    ),
    explain(
      'Tuples group different types',
      'A tuple groups a fixed number of values that may have different types: `("Ada", 36)`. Read the parts by position with a dot: `pair.0` is "Ada" and `pair.1` is 36. A tuple does not grow, and `{:?}` can show it. Use a tuple for a small, short-lived group; for anything bigger you will learn to name the parts (structs, Chapter 2).',
      L('fn main() {', '    let pair = ("Ada", 36);', '    println!("{} is {}", pair.0, pair.1);', '    println!("{:?}", pair);', '}'),
      'Ada is 36\n("Ada", 36)',
    ),
    watch(
      'Follow the snippet. days is an array and days[1] is its second item, 28. scores starts empty, gets 90 and 75, so it has two items. The for loop shows each. The last two lines show 28, the length 2 and the first part of the pair, Ada; then get(1) finds item 1 and gives Some(75), while get(5) finds nothing and gives None.',
      '90\n75\n28 2 Ada\nSome(75) None',
    ),
    gotcha(
      'A vector you change must be declared `mut`. Calling push on a non-mut vector is rejected with E0596, "cannot borrow `v` as mutable, as it is not declared as mutable". The help line suggests `let mut v`. It is the same rule as for any variable.',
      colNoMut,
      undefined,
      { code: 'E0596', line: 3 },
    ),
    recap(
      'Arrays have a fixed size ([T; N]); Vec grows with push; items are numbered from 0.',
      'v[i] panics when i is out of range; v.get(i) returns Some(value) or None instead.',
      'for x in &v visits every item; a tuple (a, b) groups different types, read with .0 and .1.',
      'A vector that changes must be declared mut (E0596 otherwise).',
    ),
  ],

  // ------------------------------------------------------------ rust-input
  'rust-input': [
    guess(
      'A guess first. This program reads one line and doubles it as a number. What happens when the person types abc?',
      inputSnippet,
      ['It shows double: abcabc', 'It shows double: 0', 'It stops with a panic', 'It asks again'],
      2,
      'abc is not a number, so parse gives an error value, and unwrap turns "an error value" into a panic. The program stops at line 6. Input from a person can always be wrong, which is why later chapters handle that error instead of crashing.',
      undefined,
      { stdin: 'abc\n', panic: 'ParseIntError' },
    ),
    explain(
      'Reading one line',
      '`use std::io;` lets you write `io::stdin()` for the standard input, where typed text arrives. `read_line(&mut line)` appends the next typed line to the String `line`; the `&mut` lends it so it can be changed (details in Chapter 1). The typed Enter key comes along, so the text ends with a newline. `unwrap()` means "give me the result, or stop the program if it failed". Here the input is 21.',
      L('use std::io;', '', 'fn main() {', '    let mut line = String::new();', '    io::stdin().read_line(&mut line).unwrap();', '    println!("[{}]", line.trim());', '}'),
      { output: '[21]', stdin: '21\n' },
    ),
    explain(
      'Parsing text into a number',
      'Everything typed is text. `trim()` removes spaces and the newline from both ends, and `parse()` turns the text into a number. `parse` can fail (the text may not be a number), so it returns a `Result`: either `Ok(number)` or `Err(error)`. For now `unwrap()` takes the number out of an Ok and stops the program on an Err. Tell parse which type you want with `let n: i32 = ...` or `parse::<i32>()`.',
      inputSnippet,
      { output: 'double: 42', stdin: '21\n' },
    ),
    explain(
      'Many lines and words',
      '`io::stdin().lines()` gives the lines one by one, each wrapped in a Result that `unwrap()` opens. `split_whitespace()` cuts a line into words at any run of spaces, so `"3  4"` gives "3" and "4". The program below adds up every number typed, however many lines there are. Input ends when the person presses Ctrl-D (or the file ends).',
      inLines,
      { output: 'sum: 15', stdin: '1 2\n3\n4 5\n' },
    ),
    explainCE(
      'The type must be known',
      'parse can produce many types of number, and rustc will not guess. `"5".parse().unwrap()` with nothing saying which type is rejected with E0284 ("type annotations needed"). Say it: `let n: i32 = ...` or `parse::<i32>()`. This is the first of many times the compiler asks you to be specific.',
      inNoType,
      { code: 'E0284', line: 2 },
    ),
    watch(
      'Follow the snippet with the input 21. read_line stores "21" plus the newline in line. trim removes the newline, parse::<i32> turns the text "21" into the number 21 (the type comes from `let n: i32`), unwrap takes it out of the Ok, and 21 * 2 is shown. With any input that is not a whole number, unwrap would stop the program.',
      { output: 'double: 42', stdin: '21\n' },
    ),
    gotcha(
      'read_line must be given `&mut line`, a loan that lets it change the String. Passing `&line` (a read-only loan) is rejected with E0308, "mismatched types": expected `&mut String`. The fix is the single word `mut`.',
      inNoMut,
      undefined,
      { code: 'E0308', line: 5 },
    ),
    recap(
      'read_line(&mut line) appends the next typed line, including its newline; trim() removes it.',
      'Input is text: parse::<i32>() turns it into a number and returns a Result; unwrap() panics on an error.',
      'lines() and split_whitespace() read many lines and words.',
      'Say which type parse should produce (E0284), and give read_line &mut (E0308).',
    ),
  ],
};
