// Rust Chapter 1 · Ownership and borrowing: the lesson steps. rust-ownership is the WORKED EXAMPLE of the track (written with the
// engine, 2026-11-09): copy its shape. Every example is compiled and run by build-stage1.mjs with the pinned rustc; parts whose code
// rustc rejects on purpose (explainCE / gotcha with an error) record rustc's full message, which the lesson shows.
// Facts checked against the Rust Book ch. 4.1, the std docs for Copy and Clone, and the error index (E0382).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-ownership': [
    book('ch04-01-what-is-ownership.html', 'What is ownership?'),
    std('std/marker/trait.Copy.html', 'the Copy trait'),
    errorCode('E0382', 'use of a moved value'),
    errorCode('E0507', 'moving out of borrowed content'),
  ],
};

// ---------------------------------------------------------------- rust-ownership
const owGuess = L('fn main() {', '    let a = String::from("hi");', '    let b = a;', '    println!("{a}");', '}');
const owScope = L(
  'fn main() {',
  '    {',
  '        let name = String::from("Ada");',
  '        println!("inside: {name}");',
  '    } // the String that name owns is dropped here',
  '    let n = 5;',
  '    let m = n; // i32 is Copy: n is still usable',
  '    println!("{n} {m}");',
  '}',
);
const owMoveError = L(
  'fn print_len(s: String) {',
  '    println!("{} bytes", s.len());',
  '}',
  '',
  'fn main() {',
  '    let word = String::from("crab");',
  '    print_len(word);',
  '    print_len(word);',
  '}',
);
const owWaysOut = L(
  'fn print_len(s: &String) {',
  '    println!("{} bytes", s.len());',
  '}',
  '',
  'fn main() {',
  '    let word = String::from("crab");',
  '    print_len(&word);',
  '    print_len(&word);',
  '    let copy = word.clone();',
  '    println!("{word} {copy}");',
  '}',
);
const owLoop = L(
  'fn main() {',
  '    let names = vec![String::from("Ann"), String::from("Bo")];',
  '    for n in names {',
  '        println!("hi {n}");',
  '    }',
  '    println!("{} names", names.len());',
  '}',
);
export const ownershipSnippet = L(
  'fn shout(text: String) -> String {',
  '    text.to_uppercase()',
  '}',
  '',
  'fn main() {',
  '    let greeting = String::from("hello");',
  '    let loud = shout(greeting.clone());',
  '    println!("{greeting} -> {loud}");',
  '    let kept = greeting; // moved: greeting is unusable from here',
  '    println!("{kept}");',
  '}',
);

export default {
  'rust-ownership': [
    guess(
      'Before anything else, a guess. What happens when this program is built and run?',
      owGuess,
      ['It prints hi', 'It prints an empty line', 'rustc refuses to compile it', 'It compiles, then crashes while running'],
      2,
      '`let b = a;` moves the String from a to b. After a move the old name is unusable, and rustc checks that before the program exists: it stops at line 4 with error E0382, "borrow of moved value: `a`". Nothing runs.',
      undefined,
      { error: { code: 'E0382', line: 4 } },
    ),
    explain(
      'Every value has one owner',
      'A String keeps its text in memory it asked for while running. Rust needs to know when to give that memory back, without a garbage collector. The rule: every value has exactly one owner, a variable. When the owner goes out of scope (its `{ }` block ends), the value is dropped and its memory is freed. Plain numbers are different: an i32 lives entirely in the variable, so `let m = n;` just copies it. Types like that are `Copy`.',
      owScope,
      'inside: Ada\n5 5',
    ),
    explainCE(
      'A move hands ownership over',
      'Passing a String to a function moves it: the parameter s becomes the owner, and s is dropped when print_len returns. So the second call uses a value that no longer exists. Read the message from the top: `error[E0382]` names the rule, `-->` gives file:line:column, and the notes walk the story: where the value moved, where it was used after. The `help` line suggests a fix. Always fix the first error first.',
      owMoveError,
      { code: 'E0382', line: 8 },
    ),
    explain(
      'Three ways out: borrow, clone, or give it back',
      'To use a value without taking it, lend it: `&word` is a reference, a borrow that leaves word as the owner (the next chapter is all about references). To get a second, independent value, `clone()` copies the text into new memory, which costs time and memory, so clone on purpose. A function can also take ownership and hand a value back as its return value, as `shout` does in the next part.',
      owWaysOut,
      '4 bytes\n4 bytes\ncrab crab',
    ),
    watch(
      'Follow ownership through the snippet. `greeting.clone()` makes a second String, and shout takes ownership of that copy, uppercases it into a new String and returns it to loud. greeting is still the owner of the original, so line 8 can print both. Then `let kept = greeting;` moves the original into kept, and only kept may be used after that line.',
      'hello -> HELLO\nhello',
    ),
    gotcha(
      'A for loop over a vector takes the vector: `for n in names` moves names into the loop (rustc calls it an implicit `.into_iter()`), and each String moves into n in turn. After the loop, names is gone, so line 6 is rejected with E0382. To keep the vector, loop over a borrow: `for n in &names`. Taking an item out by index is the same kind of mistake: `let first = names[0];` tries to move a String out of the vector and is rejected with E0507 ("cannot move out of index"); borrow it (`&names[0]`) or clone it.',
      owLoop,
      undefined,
      { code: 'E0382', line: 6 },
    ),
    recap(
      'Every value has one owner; when the owner goes out of scope the value is dropped.',
      'Assigning or passing a non-Copy value (String, Vec) moves it, and the old name cannot be used again: error E0382.',
      'Copy types (integers, floats, bool, char, and tuples of them) are copied instead of moved.',
      'Borrow with & to use a value without taking it; clone() only when you need a second owner.',
    ),
  ],
};
