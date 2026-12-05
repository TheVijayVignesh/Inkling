// Rust Chapter 2 · Types, data and errors (1/2): checks for rust-structs, rust-enums-match, rust-option, rust-result. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { structsFull, enumsSnippet, optionSnippet, resultSnippet } from '../steps/ch2a.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// structs
const P = ['struct P {', '    x: i32,', '    y: i32,', '}', ''];
const pProg = (...body) => L(...P, ...main(...body).split('\n'));
const updateBad = L('struct Card {', '    title: String,', '    stars: u8,', '}', '', 'fn main() {', '    let a = Card { title: String::from("Ace"), stars: 5 };', '    let b = Card { stars: 4, ..a };', '    println!("{} {}", a.title, b.stars);', '}');
const noMethod = L('struct Dog {', '    age: u32,', '}', '', 'impl Dog {', '    fn years(&self) -> u32 {', '        self.age', '    }', '}', '', 'fn main() {', '    let d = Dog { age: 3 };', '    println!("{}", d.months());', '}');
const acctBad = L('struct Account {', '    balance: i32,', '}', '', 'impl Account {', '    fn deposit(&mut self, n: i32) {', '        self.balance += n;', '    }', '}', '', 'fn main() {', '    let acct = Account { balance: 10 };', '    acct.deposit(5);', '    println!("{}", acct.balance);', '}');
// enums
const dirEnum = L('enum Dir {', '    North,', '    South,', '    East,', '}', '', 'fn name(d: Dir) -> &\'static str {', '    match d {', '        Dir::North => "n",', '        Dir::South => "s",', '    }', '}', '', 'fn main() {', '    println!("{}", name(Dir::East));', '}');
const lightFix = L('enum Light {', '    Red,', '    Yellow,', '    Green,', '}', '', 'fn main() {', '    for l in [Light::Red, Light::Yellow, Light::Green] {', '        let s = match l {', '            Light::Red => "stop",', '            Light::Green => "go",', '        };', '        println!("{s}");', '    }', '}');
 const cmdMatches = (expr) => L('#[allow(dead_code)]', 'enum Cmd {', '    Go(u32),', '    Stop,', '}', '', 'fn main() {', '    let c = Cmd::Go(5);', '    let _s = Cmd::Stop;', `    println!("{}", ${expr});`, '}');
// option
const popProg = L('fn main() {', '    let mut v = vec![1, 2];', '    let n: i32 = v.pop();', '    println!("{n}");', '}');
const halfBad = L('fn half(n: i32) -> Option<i32> {', '    if n % 2 == 0 { Some(n / 2) } else { None }', '}', '', 'fn main() {', '    let n: i32 = half(8);', '    println!("{n}");', '}');
const optCase = (expr) => main('let a = Some(1);', 'let b: Option<i32> = None;', 'let _ = (a, b);', `println!("{:?}", ${expr});`);
// result
const readNoRes = L('fn read(s: &str) -> i32 {', '    let n: i32 = s.parse()?;', '    Ok(n)', '}', '', 'fn main() {', '    println!("{:?}", read("7"));', '}');
const qInMain = L('fn main() {', '    let n = "5".parse::<u8>()?;', '    println!("{n}");', '}');
const reQuestion = L('fn main() {', '    let n: i32 = "5".parse()?;', '    println!("{n}");', '}');
const panicCase = (expr) => main(`let r = ${expr};`, 'println!("{r:?}");');

export default [
  // ------------------------------------------------------------ rust-structs
  {
    concept: 'rust-structs',
    lesson: {
      mentalModel:
        'A struct groups named fields into one type (tuple structs use .0, .1; unit structs have no fields) and #[derive(Debug)] lets {:?} print it. Methods live in impl blocks: &self reads, &mut self changes (the variable must be declared mut, E0596) and self consumes the value. Type::new(...) is an associated function called with ::. Struct update syntax ..other moves the fields that are not Copy (E0382). Fields are private outside their module unless marked pub (E0616).',
      snippet: structsFull,
      gotcha: 'A private field cannot be read from outside its module (E0616); make it pub or add a method.',
    },
    questions: [
      po('a', 1, 'Fields are read with a dot and methods run on the value. What does this program show?', L('struct Rect {', '    w: u32,', '    h: u32,', '}', '', 'impl Rect {', '    fn perimeter(&self) -> u32 {', '        2 * (self.w + self.h)', '    }', '}', '', 'fn main() {', '    let r = Rect { w: 3, h: 5 };', '    println!("{} {}", r.w, r.perimeter());', '}'), ['perimeter reads both fields through &self.', 'Add the sides before doubling.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0382). On which line does it report the use of the moved field?', updateBad),
        ['Line 9, where a.title is used', 'Line 7, where a is created', 'Line 8, where b takes the rest from a', 'Line 1, the struct definition'],
        0,
        ['Which field of a moved into b?', 'rustc reports the later use, not the move itself.'],
        { checks: [rejects(updateBad, 'E0382', 9)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the struct has no method with that name. Which error code does it report? (Answer like E0000.)', noMethod),
        ['E0599'],
        'text',
        ['The message says no method named months was found.', 'Methods that do not exist are not "unresolved names".'],
        { checks: [rejects(noMethod, 'E0599', 13)] },
      ),
      po('d', 2, 'Struct update syntax fills in the other fields. What does this program show?', L('struct Style {', '    size: u32,', '    bold: bool,', '}', '', 'fn main() {', '    let base = Style { size: 12, bold: false };', '    let big = Style { size: 20, ..base };', '    println!("{} {} {}", big.size, big.bold, base.size);', '}'), ['The fields that are written win; the rest come from base.', 'All fields of base are Copy here, so base is still usable.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0596). Which one line should change so that it shows 15?',
        acctBad,
        [12],
        { line: 12, text: '    let mut acct = Account { balance: 10 };' },
        '15',
        ['deposit takes &mut self.', 'The variable must allow changes.'],
      ),
      fb('f', 3, 'Fill the blank so that area only reads the rectangle.', L('struct Rect {', '    w: u32,', '    h: u32,', '}', '', 'impl Rect {', '    fn area(___ self) -> u32 {', '        self.w * self.h', '    }', '}', '', 'fn main() {', '    let r = Rect { w: 3, h: 4 };', '    println!("{}", r.area());', '}'), [['&']], '12', ['A method that only reads borrows the value.', 'One character before self.']),
      multi(
        'g',
        3,
        'With `struct P { x: i32, y: i32 }` which of these snippets (inside fn main) does rustc reject?',
        ['let p = P { x: 1, y: 2 }; println!("{}", p.x + p.y);', 'let p = P { x: 1 }; println!("{}", p.x);', 'let p = P { x: 1, y: 2, z: 3 }; println!("{}", p.x);', 'let p = P { x: 1, y: 2 }; p.x = 5; println!("{}", p.x + p.y);', 'let mut p = P { x: 1, y: 2 }; p.x = 5; println!("{}", p.x + p.y);'],
        [1, 2, 3],
        ['A struct literal must name every field, and only the fields that exist.', 'Assigning to a field needs the variable to be mut.'],
        {
          checks: [
            { code: pProg('let p = P { x: 1, y: 2 };', 'println!("{}", p.x + p.y);'), output: '3' },
            rejects(pProg('let p = P { x: 1 };', 'println!("{}", p.x);'), 'E0063', 7),
            rejects(pProg('let p = P { x: 1, y: 2, z: 3 };', 'println!("{}", p.x);'), 'E0560', 7),
            rejects(pProg('let p = P { x: 1, y: 2 };', 'p.x = 5;', 'println!("{}", p.x + p.y);'), 'E0594', 8),
            { code: pProg('let mut p = P { x: 1, y: 2 };', 'p.x = 5;', 'println!("{}", p.x + p.y);'), output: '7' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-enums-match
  {
    concept: 'rust-enums-match',
    lesson: {
      mentalModel:
        'An enum is exactly one of several variants, and each variant may carry its own data (tuple-like, struct-like or none). match takes a value apart arm by arm, in order, binding the carried data; every variant must be covered (E0004) and `_` catches the rest. if let and let else handle one pattern, matches! gives a bool, and an arm after a catch-all is unreachable (a warning). Enums are the natural way to write a state machine.',
      snippet: enumsSnippet,
      gotcha: 'A match must cover every variant (E0004); adding a variant later makes the old matches fail, which is the point.',
    },
    questions: [
      po('a', 1, 'Each arm of the match gives a number. What does this program show?', L('enum Coin {', '    Penny,', '    Nickel,', '    Dime(u32),', '}', '', 'fn value(c: Coin) -> u32 {', '    match c {', '        Coin::Penny => 1,', '        Coin::Nickel => 5,', '        Coin::Dime(n) => n * 10,', '    }', '}', '', 'fn main() {', '    println!("{} {} {}", value(Coin::Penny), value(Coin::Dime(3)), value(Coin::Nickel));', '}'), ['The Dime arm uses the number it carries.', 'Penny and Nickel carry nothing.']),
      mcq(
        'b',
        2,
        q('rustc rejects this match. On which line does it report the error?', dirEnum),
        ['Line 1, the enum', 'Line 8, the match', 'Line 10, the South arm', 'Line 15, the call'],
        1,
        ['The error is about the match as a whole, not one arm.', 'It says a variant is not covered.'],
        { checks: [rejects(dirEnum, 'E0004', 8)] },
      ),
      sa(
        'c',
        2,
        q('Which error code does rustc report for this match? (Answer like E0000.)', dirEnum),
        ['E0004'],
        'text',
        ['It is the "non-exhaustive patterns" error.', 'A variant has no arm.'],
        { checks: [rejects(dirEnum, 'E0004', 8)] },
      ),
      po(
        'd',
        2,
        'if let handles one pattern. What does this program show?',
        L('enum Msg {', '    Say(String),', '    Quit,', '}', '', 'fn main() {', '    let a = Msg::Say(String::from("hi"));', '    let b = Msg::Quit;', '    for m in [a, b] {', '        if let Msg::Say(t) = m {', '            println!("say {t}");', '        } else {', '            println!("other");', '        }', '    }', '}'),
        ['The loop visits a, then b.', 'else catches every variant that is not Say.'],
      ),
      fix(
        'e',
        3,
        'rustc rejects this match (E0004). Which one line should change so that the program shows stop for the yellow light as well as the red one?',
        lightFix,
        [10, 11],
        { line: 10, text: '            Light::Red | Light::Yellow => "stop",' },
        'stop\nstop\ngo',
        ['One arm can list several patterns joined by |.', 'Yellow should behave like red here.'],
      ),
      fb('f', 3, 'Fill the blank with the pattern that catches every other value.', L('enum Level {', '    Low,', '    Mid,', '    High,', '}', '', 'fn score(l: Level) -> u32 {', '    match l {', '        Level::High => 10,', '        ___ => 0,', '    }', '}', '', 'fn main() {', '    println!("{} {} {}", score(Level::High), score(Level::Low), score(Level::Mid));', '}'), [['_']], '10 0 0', ['It matches anything and binds nothing.', 'One character.']),
      multi(
        'g',
        3,
        'With `enum Cmd { Go(u32), Stop }` and `let c = Cmd::Go(5);` which of these conditions are true? (Each is printed with {}.)',
        ['matches!(c, Cmd::Go(_))', 'matches!(c, Cmd::Go(n) if n > 9)', 'matches!(c, Cmd::Stop)', 'matches!(c, Cmd::Go(5) | Cmd::Stop)', 'matches!(c, Cmd::Go(0))'],
        [0, 3],
        ['`if n > 9` adds a condition to the pattern.', 'A pattern with a number matches only that number.'],
        {
          checks: ['matches!(c, Cmd::Go(_))', 'matches!(c, Cmd::Go(n) if n > 9)', 'matches!(c, Cmd::Stop)', 'matches!(c, Cmd::Go(5) | Cmd::Stop)', 'matches!(c, Cmd::Go(0))'].map((e, i) => ({ code: cmdMatches(e), output: [0, 3].includes(i) ? 'true' : 'false' })),
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-option
  {
    concept: 'rust-option',
    lesson: {
      mentalModel:
        'Rust has no null: a value that may be missing is Option<T>, which is Some(value) or None, and an Option<i32> cannot be used as an i32 until the None case is handled (E0308 otherwise). Handle it with match, if let, unwrap_or, map, and_then, or and ok_or; inside a function that returns Option, ? gives the value or returns None early. unwrap() on a None panics, so prefer handling the missing case.',
      snippet: optionSnippet,
      gotcha: 'An Option<i32> is not an i32: put it where a number goes and rustc says E0308; decide what None means.',
    },
    questions: [
      po('a', 1, 'Some carries a value and None does not. What does this program show?', main('let a = Some(3);', 'let b: Option<i32> = None;', 'println!("{:?} {:?}", a, b);', 'println!("{} {}", a.unwrap_or(0), b.unwrap_or(7));'), ['unwrap_or takes the value, or the default when there is none.', '{:?} shows Some(...) and None.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program. On which line does it report the error?', halfBad),
        ['Line 1, the signature', 'Line 2, the body of half', 'Line 7, where n is shown', 'Line 6, where half(8) is stored'],
        3,
        ['half promises an Option.', 'The variable was declared as a plain i32.'],
        { checks: [rejects(halfBad, 'E0308', 6)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because pop returns an Option. Which error code does it report? (Answer like E0000.)', popProg),
        ['E0308'],
        'text',
        ['The variable is an i32 and the value is not.', 'The message talks about expected and found types.'],
        { checks: [rejects(popProg, 'E0308', 3)] },
      ),
      po('d', 2, 'map changes what is inside a Some and leaves None alone. What does this program show?', main('let a = Some(10);', 'let b: Option<i32> = None;', 'println!("{:?} {:?}", a.map(|n| n / 2), b.map(|n| n / 2));', 'println!("{}", a.map(|n| n + 1).unwrap_or(0) + b.unwrap_or(0));'), ['map does nothing to a None.', 'Add the two unwrapped numbers.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0308). Which one line should change so that it shows 4, and 0 when there is no half?',
        halfBad,
        [6],
        { line: 6, text: '    let n: i32 = half(8).unwrap_or(0);' },
        '4',
        ['Decide what the program should do when there is no value.', 'Use a method that supplies a default.'],
      ),
      fb('f', 3, 'Fill the blank so that the function returns None when the slice is empty.', L('fn double_first(v: &[i32]) -> Option<i32> {', '    let f = v.first()___;', '    Some(f * 2)', '}', '', 'fn main() {', '    println!("{:?} {:?}", double_first(&[4, 5]), double_first(&[]));', '}'), [['?']], 'Some(8) None', ['The function returns an Option, so it may leave early.', 'The operator is a single symbol.']),
      multi(
        'g',
        3,
        'With `let a = Some(1);` and `let b: Option<i32> = None;` which of these show Some(2) when printed with {:?}?',
        ['a.map(|n| n * 2)', 'a.and_then(|n| Some(n + 1))', 'a.unwrap_or(2)', 'b.unwrap_or(2)', 'b.or(Some(2))'],
        [0, 1, 4],
        ['unwrap_or gives the bare number, not an Option.', 'or supplies another Option when this one is None.'],
        { checks: ['a.map(|n| n * 2)', 'a.and_then(|n| Some(n + 1))', 'a.unwrap_or(2)', 'b.unwrap_or(2)', 'b.or(Some(2))'].map((e, i) => ({ code: optCase(e), output: ['Some(2)', 'Some(2)', '1', '2', 'Some(2)'][i] })) },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-result
  {
    concept: 'rust-result',
    lesson: {
      mentalModel:
        'Result<T, E> is Ok(value) or Err(error): a failure is an ordinary value, visible in the function\'s type, and the caller must look at it. ? after a Result gives the Ok value or returns the Err from the current function, so that function must itself return a compatible Result (E0277 otherwise); map_err changes the error. unwrap and expect panic on an Err. main may return Result<(), E>: an Err is printed to stderr and the program exits with code 1.',
      snippet: resultSnippet,
      gotcha: '? in a function that returns () (such as main) is E0277: change the return type or match the Result.',
    },
    questions: [
      po('a', 1, 'A Result is matched like any enum. What does this program show?', L('fn check(n: i32) -> Result<i32, String> {', '    if n >= 0 { Ok(n * 2) } else { Err(String::from("negative")) }', '}', '', 'fn main() {', '    for n in [4, -1] {', '        match check(n) {', '            Ok(v) => println!("ok {v}"),', '            Err(e) => println!("err {e}"),', '        }', '    }', '}'), ['The loop checks 4 first, then -1.', 'Ok holds the doubled number; Err holds the message.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report the use of ?', qInMain),
        ['Line 2, the line with ?', 'Line 1, the signature of main', 'Line 3, the println!', 'Line 4, the closing brace'],
        0,
        ['The ? is where an Err would have to be returned from.', 'main returns nothing, so it cannot carry an error.'],
        { checks: [rejects(qInMain, 'E0277', 2)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because ? is used in a function that returns (). Which error code does it report? (Answer like E0000.)', L('fn main() {', '    let n: i32 = "5".parse()?;', '    println!("{n}");', '}')),
        ['E0277'],
        'text',
        ['The message says ? can only be used in a function that returns Result or Option.', 'It is the same code as "trait bound not satisfied".'],
        { checks: [rejects(reQuestion, 'E0277', 2)] },
      ),
      po('d', 2, 'map_err changes the error on its way out. What does this program show?', L('fn num(s: &str) -> Result<i32, String> {', '    let n: i32 = s.parse().map_err(|_| String::from("bad"))?;', '    Ok(n + 1)', '}', '', 'fn main() {', '    println!("{:?} {:?}", num("9"), num("x"));', '}'), ['A valid number gives Ok(n + 1).', 'The parse error is replaced by the String bad.']),
      fix(
        'e',
        3,
        'rustc rejects this function (it uses ? and returns Ok). Which one line should change so that the program shows Ok(7)?',
        readNoRes,
        [1],
        { line: 1, text: 'fn read(s: &str) -> Result<i32, std::num::ParseIntError> {' },
        'Ok(7)',
        ['The function body already returns Ok.', 'The signature has to promise a Result.'],
      ),
      fb('f', 3, 'Fill the blank so that a bad number returns the error instead of stopping the program.', L('fn num(s: &str) -> Result<i32, std::num::ParseIntError> {', '    let n: i32 = s.parse()___;', '    Ok(n * 3)', '}', '', 'fn main() {', '    println!("{}", num("5").is_ok());', '    println!("{}", num("x").is_err());', '}'), [['?']], 'true\ntrue', ['It is the same operator as in the Option lesson, now on a Result.', 'A single symbol.']),
      multi(
        'g',
        3,
        'Which of these expressions make the program panic? (Each is stored in r and printed with {:?}.)',
        ['"x".parse::<i32>().unwrap()', '"x".parse::<i32>().unwrap_or(0)', '"x".parse::<i32>().expect("number")', '"x".parse::<i32>().ok()', '"7".parse::<i32>().unwrap()'],
        [0, 2],
        ['unwrap and expect stop the program on an Err.', 'The last one parses fine.'],
        {
          checks: [
            { code: panicCase('"x".parse::<i32>().unwrap()'), panic: 'ParseIntError' },
            { code: panicCase('"x".parse::<i32>().unwrap_or(0)'), output: '0' },
            { code: panicCase('"x".parse::<i32>().expect("number")'), panic: 'number' },
            { code: panicCase('"x".parse::<i32>().ok()'), output: 'None' },
            { code: panicCase('"7".parse::<i32>().unwrap()'), output: '7' },
          ],
        },
      ),
    ],
  },
];
