// Rust Chapter 0 · First steps (3/3): checks for rust-functions, rust-collections-intro, rust-input. See ch0a.mjs for the key rules.
// Predict-output programs read no input (they parse text literals); the input checks run with `stdin` in their verify spec.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { functionsSnippet, collectionsSnippet, inputSnippet } from '../steps/ch0c.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// functions
const cubeSemi = L('fn cube(n: i32) -> i32 {', '    let c = n * n * n;', '    c;', '}', '', 'fn main() {', '    println!("{}", cube(3));', '}');
const addThree = L('fn add(a: i32, b: i32) -> i32 {', '    a + b', '}', '', 'fn main() {', '    println!("{}", add(1, 2, 3));', '}');
const stepBad = L('fn step(n: i32) -> i32 {', '    n + 5;', '}', '', 'fn main() {', '    println!("{}", step(1));', '}');
// collections
const lastBad = L('fn main() {', '    let v = vec![4, 8, 15];', '    println!("{}", v[v.len()]);', '}');
const pushNames = L('fn main() {', '    let names = vec!["Ann"];', '    names.push("Bo");', '    println!("{}", names.len());', '}');
const idxPanic = L('fn main() {', '    let items = [5, 6, 7];', '    let mut i = 0;', '    while i <= items.len() {', '        println!("{}", items[i]);', '        i += 1;', '    }', '}');
// input
const twoLines = L('use std::io;', '', 'fn main() {', '    let mut total = 0;', '    for line in io::stdin().lines() {', '        total += line.unwrap().trim().parse::<i32>().unwrap();', '    }', '    println!("{total}");', '}');
const noTrim = L('use std::io;', '', 'fn main() {', '    let mut line = String::new();', '    io::stdin().read_line(&mut line).unwrap();', '    let n: i32 = line.parse().unwrap();', '    println!("{}", n + 1);', '}');
const typeNeeded = L('fn main() {', '    let text = "42";', '    let age = text.parse().unwrap();', '    println!("{age}");', '}');

export default [
  // ------------------------------------------------------------ rust-functions
  {
    concept: 'rust-functions',
    lesson: {
      mentalModel:
        'A function is fn name(param: Type) -> ReturnType { body }: parameters always have written types. The last expression of the body, without a semicolon, is the return value; return leaves early. A call is replaced by the value it returns. A semicolon turns an expression into a statement, so a stray one makes the body end with the unit value () and fails with E0308. The number of arguments must match the parameters (E0061).',
      snippet: functionsSnippet,
      gotcha: 'Calling a function with the wrong number of arguments is E0061; a semicolon on the last line makes it return () (E0308).',
    },
    questions: [
      po('a', 1, 'Calls are worked out from the inside out. What does this program show?', L('fn double(n: i32) -> i32 {', '    n * 2', '}', '', 'fn main() {', '    println!("{}", double(double(3)) + double(1));', '}'), ['double(3) is 6, and double(6) is 12.', 'Then add double(1).']),
      mcq(
        'b',
        2,
        q('This function never gives back the number it promises. On which line does the `-->` arrow of the error point?', cubeSemi),
        ['Line 2, where c is created', 'Line 3, where c is mentioned alone', 'Line 7, where cube is called', 'Line 1, the signature'],
        3,
        ['rustc points at the place that promised a value.', 'What does the body give back after line 3?'],
        { checks: [rejects(cubeSemi, 'E0308', 1)] },
      ),
      po(
        'c',
        2,
        'return leaves a function early. What does this program show?',
        L('fn describe(n: i32) -> i32 {', '    if n < 0 {', '        return -1;', '    }', '    n * 10', '}', '', 'fn main() {', '    println!("{} {}", describe(-5), describe(5));', '}'),
        ['A negative number takes the early return.', 'Otherwise the last expression is the result.'],
      ),
      sa(
        'd',
        2,
        q('rustc rejects this program because of the number of arguments. Which error code does it report? (Answer like E0000.)', addThree),
        ['E0061'],
        'text',
        ['The call gives more values than the function has parameters.', 'It is not E0308: the types are fine.'],
        { checks: [rejects(addThree, 'E0061', 6)] },
      ),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows 6?',
        stepBad,
        [2],
        { line: 2, text: '    n + 5' },
        '6',
        ['The signature promises an i32.', 'The last line must be an expression, not a statement.'],
      ),
      fb('f', 3, 'Fill the blank so the function returns a whole number and the program shows 14.', L('fn area(w: i32, h: i32) ___ i32 {', '    w * h', '}', '', 'fn main() {', '    println!("{}", area(2, 7));', '}'), [['->']], '14', ['The type of the result goes after an arrow.', 'It is a dash and an angle bracket.']),
      po(
        'g',
        3,
        'A block is an expression, and the unit value () is shown as ().\nWhat does this program show?',
        main('let a = { println!("one"); 5 };', 'let b = { println!("two"); };', 'println!("{a} {:?}", b);'),
        ['Blocks run their statements, then give the last expression.', 'A block ending in a statement gives ().'],
      ),
    ],
  },

  // ------------------------------------------------------------ rust-collections-intro
  {
    concept: 'rust-collections-intro',
    lesson: {
      mentalModel:
        'An array is a fixed number of values of one type ([T; N]); a Vec grows (Vec::new, vec!, push, len); both are numbered from 0. v[i] with i out of range panics at run time; v.get(i) returns Some(value) or None. for x in &v visits every item, and a tuple (a, b) groups values of different types, read with .0 and .1. A collection you change must be declared mut (E0596).',
      snippet: collectionsSnippet,
      gotcha: 'v[v.len()] is one past the end: the last item is v[v.len() - 1]. A vector you push to must be mut.',
    },
    questions: [
      po('a', 1, 'Items are numbered from 0. What does this program show?', main('let v = vec![10, 20, 30];', 'println!("{} {}", v[0], v[2]);', 'println!("{}", v.len());'), ['The first item is number 0.', 'len() counts the items.']),
      mcq(
        'b',
        2,
        q('What happens when this program runs?', lastBad),
        ['It shows 15', 'It shows 0', 'rustc refuses to compile it', 'It panics while running'],
        3,
        ['len() is 3, and the items are numbered 0, 1 and 2.', 'The compiler does not know the length of a vector, only the running program does.'],
        { checks: [{ code: lastBad, panic: 'index out of bounds' }] },
      ),
      sa(
        'c',
        2,
        q('push changes a vector, and this one was not declared to change. Which error code does rustc report? (Answer like E0000.)', pushNames),
        ['E0596'],
        'text',
        ['push changes the vector.', 'The message says the variable is not declared as mutable.'],
        { checks: [rejects(pushNames, 'E0596', 3)] },
      ),
      po('d', 2, 'get never panics. What does this program show?', main('let v = vec![3, 6, 9];', 'println!("{:?}", v.get(2));', 'println!("{:?}", v.get(3));', 'println!("{}", v.len());'), ['get returns Some(value) when the item exists.', 'It returns None when it does not.']),
      fix(
        'e',
        3,
        'This program should show the last item of the vector, but it panics. Which one line should change?',
        lastBad,
        [3],
        { line: 3, text: '    println!("{}", v[v.len() - 1]);' },
        '15',
        ['Count the items, then count from zero.', 'The last item is one before len.'],
      ),
      fb('f', 3, 'Fill the blank so the program shows how many items the vector has.', L('fn main() {', '    let mut v = Vec::new();', '    v.push(5);', '    v.push(6);', '    v.push(7);', '    println!("{}", v.___());', '}'), [['len']], '3', ['The method that counts items has a short name.', 'Three letters.']),
      multi(
        'g',
        3,
        'With `let v = vec![10, 20, 30];` which expressions show 20 when printed with {:?}?',
        ['v[1]', 'v[v.len() - 2]', 'v[2]', 'v.get(1)', 'v[0] * 2'],
        [0, 1, 4],
        ['Item numbers start at 0.', 'get does not return the bare item.'],
        {
          checks: ['v[1]', 'v[v.len() - 2]', 'v[2]', 'v.get(1)', 'v[0] * 2'].map((c, i) => ({
            code: main('let v = vec![10, 20, 30];', `println!("{:?}", ${c});`),
            output: ['20', '20', '30', 'Some(20)', '20'][i],
          })),
        },
      ),
      mcq(
        'h',
        3,
        q('The loop below visits the items of the array. What happens when it runs?', idxPanic),
        ['It shows 5, 6 and 7 and then panics', 'It shows 5, 6 and 7 and ends', 'It shows 5, 6, 7 and 0', 'rustc refuses to compile it'],
        0,
        ['What is i the last time the condition is true?', '<= includes the length itself.'],
        { checks: [{ code: idxPanic, panic: 'index out of bounds', output: '5\n6\n7' }] },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-input
  {
    concept: 'rust-input',
    lesson: {
      mentalModel:
        'io::stdin().read_line(&mut line) appends the next typed line, newline included, to a String; trim() removes the newline and parse::<i32>() turns text into a number. parse returns a Result (Ok or Err), and unwrap() stops the program with a panic on an Err. lines() reads many lines and split_whitespace() cuts a line into words. The type to parse into must be written (E0284), and read_line wants &mut.',
      snippet: inputSnippet,
      verify: { output: 'double: 42', stdin: '21\n' },
      gotcha: 'Forgetting trim() leaves the newline in the text, and parse then fails on it with an Err.',
    },
    questions: [
      po('a', 1, 'Text from a person is trimmed and parsed. What does this program show?', main('let text = "  12 ";', 'let n: i32 = text.trim().parse().unwrap();', 'println!("{}", n + 1);'), ['trim removes the spaces at both ends.', 'The number is 12 before 1 is added.']),
      mcq(
        'b',
        2,
        q('The person types 4, presses Enter, types 6 and presses Enter. What does this program show?', twoLines),
        ['10', '46', '4', 'It panics'],
        0,
        ['Each line is parsed into a number before it is added.', 'lines() gives one line at a time.'],
        { checks: [{ code: twoLines, stdin: '4\n6\n', output: '10' }] },
      ),
      sa(
        'c',
        2,
        'The person types 42 and presses Enter. read_line stores the typed characters and the newline that Enter adds. After this, what does line.len() give? Answer with the number.',
        ['3'],
        'number',
        ['The newline is a character too.', 'Two digits plus one more.'],
        { checks: [{ code: main('let line = String::from("42\\n");', 'println!("{}", line.len());'), output: '3' }] },
      ),
      sa(
        'd',
        2,
        q('rustc rejects this program because it cannot tell which type of number to produce. Which error code does it report? (Answer like E0000.)', typeNeeded),
        ['E0284'],
        'text',
        ['The message asks for type annotations.', 'The variable has no type and parse can produce many.'],
        { checks: [rejects(typeNeeded, 'E0284', 3)] },
      ),
      fix(
        'e',
        3,
        'When the person types 5 this program panics when it parses. Which one line should change so that it shows 6?',
        noTrim,
        [6],
        { line: 6, text: '    let n: i32 = line.trim().parse().unwrap();' },
        { output: '6', stdin: '5\n' },
        ['What does read_line add at the end of the text?', 'Clean the text before parsing it.'],
        { stdin: '5\n' },
      ),
      fb('f', 3, 'Fill the blank so the program turns the typed text into a number and shows its double.', L('use std::io;', '', 'fn main() {', '    let mut line = String::new();', '    io::stdin().read_line(&mut line).unwrap();', '    let n: i32 = line.trim().___().unwrap();', '    println!("{}", n * 2);', '}'), [['parse']], { output: '14', stdin: '7\n' }, ['The method converts text into another type.', 'The type comes from the annotation on n.']),
      po(
        'g',
        3,
        'split_whitespace cuts text into words. What does this program show?',
        main('let nums = "3  4 5";', 'let mut sum = 0;', 'for w in nums.split_whitespace() {', '    sum += w.parse::<i32>().unwrap();', '}', 'println!("{sum}");'),
        ['Runs of spaces count as one separator.', 'Each word is parsed before it is added.'],
      ),
    ],
  },
];
