// Rust Chapter 1 · Ownership and borrowing (2/2): checks for rust-clone-copy, rust-borrowing, rust-slices. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { cloneSnippet, borrowSnippet, slicesSnippet } from '../steps/ch1b.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// clone-copy
const tagDerive = L('#[derive(Clone, Copy)]', 'struct Tag {', '    label: String,', '}', '', 'fn main() {', '    let t = Tag { label: String::from("x") };', '    let u = t;', '}');
const dataLoop = L('fn total(items: Vec<i32>) -> usize {', '    items.len()', '}', '', 'fn main() {', '    let data = vec![1, 2, 3];', '    for _ in 0..2 {', '        println!("{}", total(data));', '    }', '}');
const pointNoCopy = L('#[derive(Debug)]', 'struct Point {', '    x: i32,', '    y: i32,', '}', '', 'fn main() {', '    let a = Point { x: 1, y: 2 };', '    let b = a;', '    println!("{} {}", a.x + a.y, b.x + b.y);', '}');
const copyTry = (init, show) => L('fn main() {', `    let a = ${init};`, '    let b = a;', `    println!("${show}", a, b);`, '}');
// borrowing
const twoMutLine = L('fn main() {', '    let mut name = String::from("ab");', '    let first = &mut name;', '    let second = &mut name;', '    first.push(\'c\');', '    second.push(\'d\');', '    println!("{name}");', '}');
const clearList = L('fn main() {', '    let mut names = vec![String::from("Ann"), String::from("Bo")];', '    let first = &names[0];', '    names.clear();', '    println!("{first}");', '}');
const addItem = L('fn add_item(list: &Vec<String>) {', '    list.push(String::from("x"));', '}', '', 'fn main() {', '    let mut items = Vec::new();', '    add_item(&mut items);', '    add_item(&mut items);', '    println!("{}", items.len());', '}');
// slices
const emojiSlice = L('fn main() {', '    let s = String::from("naïve");', '    println!("{}", &s[0..3]);', '}');
const idxName = L('fn main() {', '    let name = "Ferris";', '    let first = name[0];', '    println!("{first}");', '}');
const clearFix = L('fn main() {', '    let mut s = String::from("hello world");', '    let w = &s[0..5];', '    s.clear();', '    println!("{w}");', '}');
const lenOf = (call) => L('fn len_of(s: &str) -> usize {', '    s.len()', '}', '', 'fn main() {', '    let owned = String::from("abc");', `    println!("{}", ${call});`, '    println!("{owned}");', '}');

export default [
  // ------------------------------------------------------------ rust-clone-copy
  {
    concept: 'rust-clone-copy',
    lesson: {
      mentalModel:
        'A type is Copy when duplicating its bytes makes an independent value: integers, floats, bool, char, shared references, and tuples, arrays and structs made only of Copy parts. Assigning or passing such a value copies it and the original stays usable. A type with a String or Vec inside cannot be Copy (E0204) and moves instead; clone() makes an explicit deep copy, which costs time and memory, so prefer a reference. Add Copy to your own struct with #[derive(Clone, Copy)].',
      snippet: cloneSnippet,
      gotcha: 'A move inside a loop fails on the second round (E0382, "moved in previous iteration"); borrow with & or clone on purpose.',
    },
    questions: [
      po(
        'a',
        1,
        'A Copy struct is duplicated on assignment. What does this program show?',
        L('#[derive(Clone, Copy)]', 'struct Pt {', '    x: i32,', '}', '', 'fn main() {', '    let mut a = Pt { x: 1 };', '    let b = a;', '    a.x = 5;', '    println!("{} {}", a.x, b.x);', '}'),
        ['`let b = a;` copies the struct.', 'Changing a afterwards cannot change b.'],
      ),
      mcq(
        'b',
        2,
        q('What does rustc do with this program? Pick the best description.', tagDerive),
        ['It compiles: Tag is Copy', 'It rejects the derive with E0204', 'It compiles, but `let u = t;` copies the String', 'It rejects line 8 with E0382'],
        1,
        ['What does a String own that a plain number does not?', 'The derive is checked where it is written, before any use of the type.'],
        { checks: [rejects(tagDerive, 'E0204', 2)] },
      ),
      sa(
        'c',
        2,
        q('This loop moves `data` into total on every round, and rustc rejects it. Which error code does it report? (Answer like E0000.)', dataLoop),
        ['E0382'],
        'text',
        ['The value is used again after it was moved, in the next round.', 'It is the code for "use of moved value".'],
        { checks: [rejects(dataLoop, 'E0382', 8)] },
      ),
      po(
        'd',
        2,
        'clone makes an independent value. What does this program show?',
        main('let original = vec![1, 2];', 'let mut copy = original.clone();', 'copy.push(3);', 'copy.push(4);', 'println!("{} {}", original.len(), copy.len());'),
        ['Pushing to the clone does not touch the original.', 'Count the items of each vector.'],
      ),
      fix(
        'e',
        3,
        'rustc rejects this program (E0382). Which one line should change so that both values print?',
        pointNoCopy,
        [1, 9, 10],
        { line: 1, text: '#[derive(Debug, Clone, Copy)]' },
        '3 3',
        ['The assignment on line 9 moves a because Point is not Copy.', 'Make the type Copy where it is declared.'],
      ),
      fb(
        'f',
        3,
        'Fill the blank so the program compiles and shows the same list twice.',
        L('fn main() {', '    let a = vec![String::from("x")];', '    let b = a.___();', '    println!("{:?} {:?}", a, b);', '}'),
        [['clone']],
        '["x"] ["x"]',
        ['A Vec of Strings is not Copy.', 'The method that makes a deep copy.'],
      ),
      multi(
        'g',
        3,
        'Which of these values are Copy, so that `let b = a;` leaves a usable? (a is the value shown.)',
        ['(1_i32, true)', '[1_u8, 2, 3, 4]', '"hi"', 'Some(5_i32)', 'String::from("hi")', 'vec![1]'],
        [0, 1, 2, 3],
        ['A value is Copy when everything inside it is Copy.', 'A shared reference such as a string literal is Copy.'],
        {
          checks: [
            { code: copyTry('(1_i32, true)', '{:?} {:?}'), output: '(1, true) (1, true)' },
            { code: copyTry('[1_u8, 2, 3, 4]', '{:?} {:?}'), output: '[1, 2, 3, 4] [1, 2, 3, 4]' },
            { code: copyTry('"hi"', '{} {}'), output: 'hi hi' },
            { code: copyTry('Some(5_i32)', '{:?} {:?}'), output: 'Some(5) Some(5)' },
            rejects(copyTry('String::from("hi")', '{} {}'), 'E0382', 4),
            rejects(copyTry('vec![1]', '{:?} {:?}'), 'E0382', 4),
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-borrowing
  {
    concept: 'rust-borrowing',
    lesson: {
      mentalModel:
        '&x lends read-only access to a value without moving it; any number of & references may exist at once. &mut x lends write access, and then there can be no other reference at all: many readers or one writer. A borrow lasts until its last use. Breaking the rule is E0499 (two &mut), E0502 (mutable while borrowed) or E0506 (assigning to a borrowed value), and trying to change through & is E0596. A function that changes its argument takes &mut T.',
      snippet: borrowSnippet,
      gotcha: 'A parameter of type &T is read-only: pushing through it is E0596; the signature must say &mut T and the call must pass &mut.',
    },
    questions: [
      po('a', 1, 'A mutable reference changes the original. What does this program show?', main('let mut x = 10;', 'let r = &mut x;', '*r += 5;', 'println!("{x}");'), ['*r means the value r points to.', 'r is last used before x is read.']),
      mcq(
        'b',
        2,
        q('rustc refuses this program (E0499). On which line does it report the second mutable borrow?', twoMutLine),
        ['Line 2', 'Line 3', 'Line 4', 'Line 6'],
        2,
        ['Which line is the second `&mut name`?', 'The first borrow must still be alive for the error to appear.'],
        { checks: [rejects(twoMutLine, 'E0499', 4)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the vector is changed while a reference into it is still used. Which error code does it report? (Answer like E0000.)', clearList),
        ['E0502'],
        'text',
        ['clear needs a mutable borrow while first is a shared one.', 'It is not E0499: there is only one &mut.'],
        { checks: [rejects(clearList, 'E0502', 4)] },
      ),
      po(
        'd',
        2,
        'Shared borrows leave the owner in charge. What does this program show?',
        L('fn size(s: &String) -> usize {', '    s.len()', '}', '', 'fn main() {', '    let word = String::from("crab");', '    let a = size(&word);', '    let b = size(&word);', '    println!("{a} {b} {word}");', '}'),
        ['size only borrows word.', 'word is still the owner afterwards.'],
      ),
      fix(
        'e',
        3,
        'rustc rejects this program (E0596). Which one line should change so that it shows 2?',
        addItem,
        [1, 2, 7, 8],
        { line: 1, text: 'fn add_item(list: &mut Vec<String>) {' },
        '2',
        ['The function changes its argument.', 'main would then have to lend a mutable reference too.'],
        { },
      ),
      fb('f', 3, 'Fill the blank so that the function changes the caller\'s number.', L('fn bump(n: ___ i32) {', '    *n += 1;', '}', '', 'fn main() {', '    let mut x = 1;', '    bump(&mut x);', '    println!("{x}");', '}'), [['&mut']], '2', ['The function writes through the reference.', 'The call already passes `&mut x`.']),
      multi(
        'g',
        3,
        'Which of these snippets (each inside fn main) does rustc reject?',
        [
          'let mut a = 1; let r = &a; a = 2; println!("{r}");',
          'let mut a = 1; let r = &a; println!("{r}"); a = 2; println!("{a}");',
          'let mut s = String::new(); let r = &mut s; r.push(\'x\'); s.push(\'y\'); println!("{s}");',
          'let mut s = String::new(); let r = &mut s; s.push(\'y\'); r.push(\'x\');',
          'let a = 1; let r1 = &a; let r2 = &a; println!("{r1}{r2}");',
        ],
        [0, 3],
        ['A borrow ends at its last use.', 'Look for a use of the old reference after the owner was used.'],
        {
          checks: [
            rejects(main('let mut a = 1;', 'let r = &a;', 'a = 2;', 'println!("{r}");'), 'E0506', 4),
            { code: main('let mut a = 1;', 'let r = &a;', 'println!("{r}");', 'a = 2;', 'println!("{a}");'), output: '1\n2' },
            { code: main('let mut s = String::new();', 'let r = &mut s;', "r.push('x');", "s.push('y');", 'println!("{s}");'), output: 'xy' },
            rejects(main('let mut s = String::new();', 'let r = &mut s;', "s.push('y');", "r.push('x');"), 'E0499', 4),
            { code: main('let a = 1;', 'let r1 = &a;', 'let r2 = &a;', 'println!("{r1}{r2}");'), output: '11' },
          ],
        },
      ),
      po(
        'h',
        3,
        'Method calls dereference automatically, however many references there are. What does this program show?',
        main('let v = vec![1, 2, 3];', 'let r = &v;', 'let rr = &r;', 'println!("{} {}", rr.len(), r[0]);'),
        ['A reference to a reference still reaches the Vec for method calls.', 'Indexing works through one reference too.'],
      ),
    ],
  },

  // ------------------------------------------------------------ rust-slices
  {
    concept: 'rust-slices',
    lesson: {
      mentalModel:
        'A slice (&str, &[T]) is a borrowed view of part of a sequence: a pointer plus a length, with no copying. &s[a..b] counts bytes (for strings it must land on character boundaries or the program panics) and s[0] on a String is E0277. While a slice is alive its owner cannot be changed (E0502). Functions that only read text or items should take &str or &[T], so callers can pass literals, Strings and slices alike.',
      snippet: slicesSnippet,
      gotcha: 'A slice borrows its owner: clearing the String while a slice of it is still used is E0502.',
    },
    questions: [
      po('a', 1, 'A range without a start or an end reaches to the edge. What does this program show?', main('let nums = [1, 2, 3, 4, 5];', 'println!("{:?} {:?}", &nums[1..], &nums[..2]);'), ['`&nums[1..]` goes to the end.', '`&nums[..2]` stops before item 2.']),
      mcq(
        'b',
        2,
        q('What happens when this program runs? (ï takes two bytes in UTF-8.)', emojiSlice),
        ['It shows nai', 'It shows na', 'rustc refuses to compile it', 'It stops with a panic'],
        3,
        ['Where do the bytes of each letter start and end?', 'Byte 3 is inside the second byte of ï.'],
        { checks: [{ code: emojiSlice, panic: 'is not a char boundary' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a string cannot be indexed by a single number. Which error code does it report? (Answer like E0000.)', idxName),
        ['E0277'],
        'text',
        ['The message says the type cannot be indexed by an integer.', 'It is the same code as "trait not implemented".'],
        { checks: [rejects(idxName, 'E0277', 3)] },
      ),
      po('d', 2, 'split_at cuts a slice in two. What does this program show?', main('let v = [4, 5, 6, 7];', 'let (left, right) = v.split_at(1);', 'println!("{left:?} {right:?} {:?}", right.first());'), ['The split point is the first item of the right half.', 'first() returns an Option.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0502). Which one line should change so that it shows hello? (Hint: take a copy of the text instead of a view.)',
        clearFix,
        [3, 4],
        { line: 3, text: '    let w = s[0..5].to_string();' },
        'hello',
        ['A String owns its text: it survives clear().', 'The fix is where w is made.'],
      ),
      fb('f', 3, 'Fill the blank with a range so the slice is [20, 30].', L('fn main() {', '    let nums = [10, 20, 30, 40];', '    let mid = &nums[___];', '    println!("{mid:?}");', '}'), [['1..3', '1..=2']], '[20, 30]', ['Items are numbered from 0.', 'The end of `..` is not included.']),
      multi(
        'g',
        3,
        'With `let s = "hello world";` which slices show world?',
        ['&s[6..]', '&s[6..11]', '&s[6..=10]', '&s[5..]', '&s[7..]'],
        [0, 1, 2],
        ['Count bytes from 0: where does w sit?', 'A leading space would also be shown.'],
        {
          checks: ['&s[6..]', '&s[6..11]', '&s[6..=10]', '&s[5..]', '&s[7..]'].map((c, i) => ({ code: main('let s = "hello world";', `println!("[{}]", ${c});`), output: ['[world]', '[world]', '[world]', '[ world]', '[orld]'][i] })),
        },
      ),
      multi(
        'h',
        3,
        'len_of takes a &str. Which calls compile? (`owned` is a String.)',
        ['len_of("hi")', 'len_of(&owned)', 'len_of(owned)', 'len_of(&owned[1..])', 'len_of(owned.clone())'],
        [0, 1, 3],
        ['The parameter is a borrowed view, not an owned String.', 'Two of the calls hand over a String itself.'],
        {
          checks: [
            { code: lenOf('len_of("hi")'), output: '2\nabc' },
            { code: lenOf('len_of(&owned)'), output: '3\nabc' },
            rejects(lenOf('len_of(owned)'), 'E0308', 7),
            { code: lenOf('len_of(&owned[1..])'), output: '2\nabc' },
            rejects(lenOf('len_of(owned.clone())'), 'E0308', 7),
          ],
        },
      ),
    ],
  },
];
