// Rust Chapter 1 · Ownership and borrowing (2/2): rust-clone-copy, rust-borrowing, rust-slices. Facts follow the Rust Book ch. 4.2 and 4.3,
// the std docs for Copy and Clone, and the error index (E0204, E0382, E0499, E0502, E0506, E0596, E0277). Everything is compiled and run
// by build-stage1.mjs with the pinned rustc; the lesson shows the recorded messages.
import { L, guess, explain, explainCE, explainPanic, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-clone-copy': [
    std('std/marker/trait.Copy.html', 'the Copy trait'),
    std('std/clone/trait.Clone.html', 'the Clone trait'),
    book('ch04-01-what-is-ownership.html', 'What is ownership? (stack-only data: Copy)'),
    errorCode('E0204', 'Copy cannot be implemented'),
  ],
  'rust-borrowing': [
    book('ch04-02-references-and-borrowing.html', 'References and borrowing'),
    errorCode('E0499', 'two mutable borrows'),
    errorCode('E0502', 'a mutable borrow while borrowed'),
    errorCode('E0596', 'borrowing as mutable from an immutable binding'),
  ],
  'rust-slices': [
    book('ch04-03-slices.html', 'The slice type'),
    std('std/primitive.str.html', 'the str type'),
    std('std/primitive.slice.html', 'slices (split_at, first, last)'),
    errorCode('E0277', 'a trait bound is not satisfied (indexing a String)'),
  ],
};

// ---------------------------------------------------------------- rust-clone-copy
export const cloneSnippet = L(
  '#[derive(Debug, Clone, Copy)]',
  'struct Point {',
  '    x: i32,',
  '    y: i32,',
  '}',
  '',
  'fn main() {',
  '    let a = Point { x: 1, y: 2 };',
  '    let b = a;',
  '    let names = vec![String::from("Ann")];',
  '    let more = names.clone();',
  '    println!("{} {} {} {}", a.x, b.y, names.len(), more.len());',
  '}',
);
const ccDeriveBad = L('#[derive(Clone, Copy)]', 'struct User {', '    name: String,', '}', '', 'fn main() {}');
const ccLoop = L('fn show(text: String) {', '    println!("{text}");', '}', '', 'fn main() {', '    let word = String::from("hi");', '    for _ in 0..2 {', '        show(word);', '    }', '}');

// ---------------------------------------------------------------- rust-borrowing
export const borrowSnippet = L(
  'fn count(list: &Vec<i32>) -> usize {',
  '    list.len()',
  '}',
  '',
  'fn add_one(list: &mut Vec<i32>) {',
  '    list.push(1);',
  '}',
  '',
  'fn main() {',
  '    let mut nums = vec![5, 6];',
  '    println!("{}", count(&nums));',
  '    add_one(&mut nums);',
  '    let first = &nums[0];',
  '    println!("{first} {}", nums.len());',
  '}',
);
const brTwoMut = L('fn main() {', '    let mut s = String::from("a");', '    let r1 = &mut s;', '    let r2 = &mut s;', '    r1.push(\'b\');', '    r2.push(\'c\');', '}');
const brNoMut = L('fn add_item(list: &Vec<String>) {', '    list.push(String::from("x"));', '}', '', 'fn main() {', '    let mut items = Vec::new();', '    add_item(&items);', '    println!("{}", items.len());', '}');

// ---------------------------------------------------------------- rust-slices
export const slicesSnippet = L(
  'fn head(s: &str) -> &str {',
  '    &s[..3]',
  '}',
  '',
  'fn main() {',
  '    let word = String::from("crabby");',
  '    let part = head(&word);',
  '    let nums = [10, 20, 30, 40];',
  '    let mid = &nums[1..3];',
  '    println!("{part} {mid:?} {}", mid.len());',
  '}',
);
const slBoundary = L('fn main() {', '    let s = String::from("héllo");', '    println!("start");', '    let part = &s[0..2];', '    println!("{part}");', '}');
const slIndex = L('fn main() {', '    let s = String::from("hi");', '    let c = s[0];', '    println!("{c}");', '}');
const slClear = L('fn main() {', '    let mut s = String::from("hello world");', '    let w = &s[0..5];', '    s.clear();', '    println!("{w}");', '}');

export default {
  // ------------------------------------------------------------ rust-clone-copy
  'rust-clone-copy': [
    guess(
      'A guess first. Arrays hold several values. What happens when this program is built and run?',
      L('fn main() {', '    let a = [1, 2, 3];', '    let b = a;', '    println!("{:?} {:?}", a, b);', '}'),
      ['rustc rejects line 4: a was moved', 'It shows [1, 2, 3] twice', 'It shows [1, 2, 3] and then []', 'It compiles but panics'],
      1,
      'An array of integers is Copy: `let b = a;` makes a bit-for-bit copy and a stays usable. A type is Copy when everything inside it is Copy; an array of Strings would be moved instead.',
      '[1, 2, 3] [1, 2, 3]',
    ),
    explain(
      'Copy: a cheap duplicate on assignment',
      'A type is `Copy` when duplicating its bytes is all it takes to make an independent value: integers, floats, bool, char, shared references, and tuples, arrays and structs made only of Copy parts. Assigning or passing a Copy value copies it and leaves the original usable. Add it to your own struct with `#[derive(Clone, Copy)]`. (A struct groups named fields; Chapter 2 covers them.) Because `Copy` requires `Clone`, you derive both.',
      L('#[derive(Debug, Clone, Copy)]', 'struct Point {', '    x: i32,', '    y: i32,', '}', '', 'fn main() {', '    let mut a = Point { x: 1, y: 2 };', '    let b = a;', '    a.x = 9;', '    println!("{} {} {} {}", a.x, a.y, b.x, b.y);', '}'),
      '9 2 1 2',
    ),
    explainCE(
      'A String inside forbids Copy',
      'A String owns memory somewhere else: duplicating its bytes would make two owners of one piece of memory, and both would free it. So a struct with a String field cannot be Copy, and a type that is Copy cannot have a destructor (`Drop`). rustc rejects the derive with E0204 and labels the field that does not implement Copy. Use `Clone` instead, and call it on purpose.',
      ccDeriveBad,
      { code: 'E0204', line: 2 },
    ),
    explain(
      'Clone: an explicit copy that may cost',
      '`clone()` makes a new, independent value. For a String or a Vec it allocates new memory and copies every item, so it can be slow for big data; Rust makes you write it so the cost is visible. The clone is separate: changing it does not change the original. Cloning just to make a borrow-checker error go away is a smell: first ask whether a reference (`&`) would do. `to_owned()`, `to_string()` and `String::from` all turn a `&str` into an owned String.',
      L('fn main() {', '    let original = vec![String::from("a")];', '    let mut copy = original.clone();', '    copy.push(String::from("b"));', '    println!("{} {}", original.len(), copy.len());', '    let s: &str = "text";', '    let owned = s.to_owned();', '    println!("{owned}");', '}'),
      '1 2\ntext',
    ),
    watch(
      'Follow the snippet. Point is Copy, so `let b = a;` copies the two numbers and a stays usable: line 12 reads a.x (1) and b.y (2). names is a Vec holding a String and is not Copy, so `names.clone()` makes a whole second Vec with its own copy of the text. Both have one item. Without the clone, using names after a move would be an error.',
      '1 2 1 1',
    ),
    gotcha(
      'A move inside a loop is a use-after-move waiting for the second round. `show(word)` moves word into the function on the first round, so in the second round the value is gone; rustc says "value moved here, in previous iteration of loop" (E0382). Pass a reference (`&word`) or clone inside the loop, if you really need a copy each time.',
      ccLoop,
      undefined,
      { code: 'E0382', line: 8 },
    ),
    recap(
      'Copy types (integers, floats, bool, char, &T, and tuples, arrays and structs of Copy parts) are duplicated on assignment.',
      'A type with a String or Vec field cannot be Copy (E0204); derive Clone and call clone() when you need a second value.',
      'clone() of a String or Vec copies all its data: cheap to write, not always cheap to run.',
      'Reach for & before clone(); a move inside a loop fails on the second round (E0382).',
    ),
  ],

  // ------------------------------------------------------------ rust-borrowing
  'rust-borrowing': [
    guess(
      'A guess first. What happens when this program is built?',
      L('fn main() {', '    let mut v = vec![1, 2, 3];', '    let first = &v[0];', '    v.push(4);', '    println!("{first}");', '}'),
      ['It shows 1', 'It shows 1 and then panics', 'rustc rejects line 4 (E0502)', 'It shows 4'],
      2,
      '`first` is a reference into the vector\'s memory. `push` may move that memory to a bigger place, which would leave `first` pointing at nothing. Rust refuses it at compile time: E0502, cannot borrow `v` as mutable because it is also borrowed as immutable.',
      undefined,
      { error: { code: 'E0502', line: 4 } },
    ),
    explain(
      'References borrow without owning',
      'A reference lends a value without giving up ownership. `&x` is a shared reference: you can read through it, and there can be many at once. `&mut x` is a mutable reference: you can change the value through it, and `*r` means "the value r points to". Method calls dereference for you, so `r.len()` works on a `&String`. The owner can use the value again once the loans are over.',
      L('fn main() {', '    let text = String::from("hi");', '    let r1 = &text;', '    let r2 = &text;', '    println!("{r1} {r2} {}", r1.len());', '    let mut n = 5;', '    let m = &mut n;', '    *m += 1;', '    println!("{n}");', '}'),
      'hi hi 2\n6',
    ),
    explainCE(
      'Many readers or one writer',
      'The rule: at any moment you may have either any number of `&` references or exactly one `&mut`, never both. That makes a data race impossible, and it also prevents bugs like changing a list while you read from it. Here two `&mut` borrows of s overlap, because r1 is still used on line 5: E0499, "cannot borrow `s` as mutable more than once at a time".',
      brTwoMut,
      { code: 'E0499', line: 4 },
    ),
    explain(
      'A borrow ends at its last use',
      'A borrow does not last until the closing brace; it lasts until its last use (rustc calls this non-lexical lifetimes). So this program is fine: `first` is last used on line 4, so line 5 may change the vector. If line 4 came after the push, it would be the guess\'s error.',
      L('fn main() {', '    let mut v = vec![1];', '    let first = &v[0];', '    println!("{first}");', '    v.push(2);', '    println!("{}", v.len());', '}'),
      '1\n2',
    ),
    watch(
      'Follow the snippet. count borrows nums with `&` and only reads: it shows 2, and nums is still ours. add_one takes `&mut`, so main must write `&mut nums` and nums must be declared mut; the vector now has three items. `first` borrows the first item, and while it is alive only reading is allowed: len() reads, so the last line shows 5 and 3.',
      '2\n5 3',
    ),
    gotcha(
      'A `&` reference is read-only. Inside `add_item`, `list` is a shared reference, so `push` is rejected with E0596 ("cannot borrow `*list` as mutable, as it is behind a `&` reference"). The fix is in the signature, `&mut Vec<String>`, and a matching `&mut items` at the call.',
      brNoMut,
      undefined,
      { code: 'E0596', line: 2 },
    ),
    recap(
      '&x lends read-only access (many at once); &mut x lends write access (only one, and no readers at the same time).',
      'Break the rule and rustc says E0499 (two &mut), E0502 (mutable while borrowed) or E0506 (assigning to a borrowed value).',
      'A borrow lasts until its last use, not until the end of the block.',
      'A function that changes its argument takes &mut T; a & parameter cannot be changed (E0596).',
    ),
  ],

  // ------------------------------------------------------------ rust-slices
  'rust-slices': [
    guess(
      'A guess first. What does this program show?',
      L('fn main() {', '    let v = [1, 2, 3, 4, 5];', '    let s = &v[1..4];', '    println!("{}", s.len());', '}'),
      ['2', '3', '4', '5'],
      1,
      '`&v[1..4]` is a slice: a view of items 1, 2 and 3 of the array. The end of `..` is not included, so the view has 3 items and nothing is copied.',
      '3',
    ),
    explain(
      'A slice is a view into memory',
      'A slice is a borrowed window onto part of a sequence: a pointer to where it starts, plus a length. `&s[a..b]` makes one from a String or &str (a and b are byte positions), `&v[a..b]` from an array or vector; `..` leaves out an end (`&v[..2]`, `&v[2..]`, `&v[..]`). The types are `&str` and `&[T]`. Nothing is copied, and the slice cannot outlive the thing it views, so the borrowing rules apply.',
      L('fn main() {', '    let s = String::from("hello world");', '    let hello = &s[0..5];', '    let world = &s[6..];', '    let v = [10, 20, 30, 40];', '    println!("{hello} {world} {:?} {:?}", &v[..2], &v[2..]);', '}'),
      'hello world [10, 20] [30, 40]',
    ),
    explain(
      'Take &str, not &String',
      'A function that only reads text should take `&str`. It accepts a literal like `"hi"`, a whole `&String` (Rust converts it) and any slice of a String, so callers need not convert anything. Taking `&String` would refuse literals and slices. The same goes for `&[T]` instead of `&Vec<T>`. Slices also come with helpers: `first()` and `last()` give Option, `split_at(i)` cuts in two.',
      L('fn len_of(s: &str) -> usize {', '    s.len()', '}', '', 'fn main() {', '    let owned = String::from("crab");', '    println!("{} {} {}", len_of("hi"), len_of(&owned), len_of(&owned[1..]));', '    let nums = [1, 2, 3];', '    let (a, b) = nums.split_at(1);', '    println!("{a:?} {b:?} {:?}", nums.last());', '}'),
      '2 4 3\n[1] [2, 3] Some(3)',
    ),
    explainCE(
      'A String cannot be indexed by a number',
      'In other languages `s[0]` is the first character. In Rust it is an error, E0277: "the type `str` cannot be indexed by `{integer}`". Strings are UTF-8, so the byte at position 0 is not always a whole character, and finding the nth character takes work. Use a range slice (`&s[0..1]`), or `s.chars().nth(0)`, which says what it costs.',
      slIndex,
      { code: 'E0277', line: 3 },
    ),
    explainPanic(
      'Slice ranges are bytes: boundaries matter',
      'The numbers in `&s[a..b]` count bytes, and a slice of a string must start and end between characters. In "héllo" the é takes two bytes, so byte 2 is in the middle of it. The compiler cannot know, so the program stops at run time with a panic: "byte index 2 is not a char boundary". Slicing ASCII text is always safe; for other text, use `chars()` or `char_indices()`.',
      slBoundary,
      'is not a char boundary',
      'start',
    ),
    watch(
      'Follow the snippet. `head(&word)` hands the whole String as a &str; the function returns the first three bytes as a new view of the same memory, "cra". `&nums[1..3]` views items 1 and 2 of the array, 20 and 30. No data was copied: part and mid are windows into word and nums, so both owners must stay alive while the windows are used.',
      'cra [20, 30] 2',
    ),
    gotcha(
      'A slice keeps the owner borrowed. `w` views the String s, so `s.clear()` (which needs `&mut s`) while `w` is still used on line 5 is E0502. The old way of storing an index never noticed that the text had changed; the slice makes the mistake a compile error.',
      slClear,
      undefined,
      { code: 'E0502', line: 4 },
    ),
    recap(
      'A slice (&str, &[T]) is a borrowed view: a pointer and a length, and no copying.',
      '&s[a..b] counts bytes and must land on character boundaries or it panics; s[0] on a String is E0277.',
      'Functions that only read should take &str or &[T], so callers can pass literals, Strings and slices.',
      'While a slice is alive, its owner cannot be changed (E0502).',
    ),
  ],
};
