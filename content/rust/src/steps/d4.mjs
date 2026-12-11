// Deferred item D-4 · rust-cow: Rc::ptr_eq, get_mut, try_unwrap, make_mut and Cow. Facts follow the std docs (Rc, Cow, ToOwned) and the
// error index (E0515, E0308). Every program is compiled and run by the build.
import { L, guess, explain, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-cow': [std('std/rc/struct.Rc.html', 'Rc (ptr_eq, get_mut, make_mut, try_unwrap)'), std('std/borrow/enum.Cow.html', 'Cow'), book('ch15-04-rc.html', 'Rc<T>, the reference counted smart pointer'), errorCode('E0515', 'return of a reference to a local')],
};

export const cowSnippet = L(
  'use std::borrow::Cow;',
  'use std::rc::Rc;',
  'fn clean(s: &str) -> Cow<\'_, str> {',
  '    if s.contains(\' \') { Cow::Owned(s.replace(\' \', "_")) } else { Cow::Borrowed(s) }',
  '}',
  'fn main() {',
  '    let mut a = Rc::new(vec![1, 2]);',
  '    let b = Rc::clone(&a);',
  '    Rc::make_mut(&mut a).push(3);',
  '    println!("{:?} {:?} {}", a, b, Rc::ptr_eq(&a, &b));',
  '    let x = clean("one two");',
  '    let y = clean("plain");',
  '    println!("{x} {y} {}", matches!(y, Cow::Borrowed(_)));',
  '}',
);
export const cowLocal = L('use std::borrow::Cow;', 'fn tag() -> Cow<\'static, str> {', '    let s = String::from("tag");', '    Cow::Borrowed(&s)', '}', 'fn main() {', '    println!("{}", tag());', '}');

export default {
  'rust-cow': [
    guess(
      'A guess first. A value has two owners, and `Rc::get_mut` asks for a mutable reference to it. What does this program show?',
      L('use std::rc::Rc;', '', 'fn main() {', '    let mut a = Rc::new(String::from("x"));', '    let b = Rc::clone(&a);', '    println!("{}", Rc::get_mut(&mut a).is_none());', '    drop(b);', '    println!("{}", Rc::get_mut(&mut a).is_some());', '}'),
      ['true, then true', 'false, then true', 'true, then false', 'It panics on the first get_mut'],
      0,
      '`Rc::get_mut` gives `Some(&mut T)` only when there is exactly one owner (and no Weak); with two owners it returns `None`, it does not panic. After `b` is dropped the count is back to 1, so the second call is `Some`. A mutable reference into shared data is the one thing Rc must never hand out.',
      'true\ntrue',
    ),
    explain(
      'ptr_eq, try_unwrap: identity and taking the value out',
      '`==` on two Rcs compares the values inside; `Rc::ptr_eq(&a, &b)` asks the other question: do they point at the same allocation? Two separate `Rc::new(vec![1])` are equal but not `ptr_eq`. `Rc::try_unwrap(rc)` moves the value out when you are the only owner (`Ok(value)`), and gives the Rc back inside `Err` when others remain. It is how a shared value becomes owned again when the sharing is over.',
      L('use std::rc::Rc;', '', 'fn main() {', '    let a = Rc::new(vec![1]);', '    let b = Rc::clone(&a);', '    let c = Rc::new(vec![1]);', '    println!("{} {} {}", Rc::ptr_eq(&a, &b), Rc::ptr_eq(&a, &c), a == c);', '    let s = Rc::new(String::from("s"));', '    let t = Rc::clone(&s);', '    let back = Rc::try_unwrap(s).unwrap_err();', '    drop(t);', '    println!("{}", Rc::try_unwrap(back).unwrap());', '}'),
      'true false true\ns',
    ),
    explain(
      'make_mut: clone on write for Rc',
      '`Rc::make_mut(&mut rc)` is the usual way to change a shared value. If the Rc is the only owner it returns `&mut T` to the value in place. If others exist it first clones the value, makes this Rc point at the clone, and returns a reference to that. The other owners keep the old value untouched, so the clone is paid only when sharing is actually in the way. It needs `T: Clone`.',
      L('use std::rc::Rc;', '', 'fn main() {', '    let mut a = Rc::new(vec![1, 2]);', '    let b = Rc::clone(&a);', '    Rc::make_mut(&mut a).push(3);', '    println!("{:?} {:?} {}", a, b, Rc::ptr_eq(&a, &b));', '    Rc::make_mut(&mut a).push(4);', '    println!("{:?} {}", a, Rc::strong_count(&b));', '}'),
      '[1, 2, 3] [1, 2] false\n[1, 2, 3, 4] 1',
    ),
    explain(
      'Cow: borrowed until it must be owned',
      '`Cow<\'a, B>` ("clone on write") is an enum with two cases: `Borrowed(&\'a B)` and `Owned(<B as ToOwned>::Owned)`; for text it is `Cow<\'a, str>`, borrowing a `&str` or owning a `String`. A function that only sometimes changes its input returns a Cow: the unchanged case costs no allocation, and the caller still gets one type, which derefs to `&str`. `into_owned()` turns either case into a `String`.',
      L('use std::borrow::Cow;', '', 'fn shout(s: &str) -> Cow<\'_, str> {', '    if s.ends_with(\'!\') { Cow::Borrowed(s) } else { Cow::Owned(format!("{s}!")) }', '}', '', 'fn main() {', '    let a = shout("hey!");', '    let b = shout("hey");', '    println!("{} {} {a} {b}", matches!(a, Cow::Borrowed(_)), matches!(b, Cow::Owned(_)));', '    let owned: String = b.into_owned();', '    println!("{}", owned.len());', '}'),
      'true true hey! hey!\n4',
    ),
    explain(
      'to_mut: copy only when you write',
      'A Cow can start borrowed and become owned later. `to_mut()` returns `&mut` to the owned value: if the Cow is still `Borrowed` it first clones the data into `Owned`, and if it is already `Owned` it does nothing. This is the same idea as `Rc::make_mut`, for one owner instead of many: reading never copies, the first write copies once. The borrowed original is never changed.',
      L('use std::borrow::Cow;', '', 'fn main() {', '    let data = [3, 1, 2];', '    let mut c = Cow::Borrowed(&data[..]);', '    println!("{}", matches!(c, Cow::Borrowed(_)));', '    c.to_mut().sort();', '    println!("{} {:?} {:?}", matches!(c, Cow::Owned(_)), c, data);', '}'),
      'true\ntrue [1, 2, 3] [3, 1, 2]',
    ),
    watch(
      'Follow the snippet. Two owners share the vector, so `make_mut` clones it for `a` before pushing 3: `a` is [1, 2, 3], `b` still [1, 2], and they no longer share (`ptr_eq` is false). `clean("one two")` has a space, so it builds an owned String "one_two"; `clean("plain")` returns its input as `Borrowed`, so the last test is true.',
      '[1, 2, 3] [1, 2] false\none_two plain true',
    ),
    gotcha(
      'A Cow that borrows must borrow from something that outlives it. Returning `Cow::Borrowed(&s)` where `s` is a local String is E0515, "cannot return value referencing local variable": the String is dropped at the end of the function. The fix is `Cow::Owned(s)`, which moves the String into the Cow.',
      cowLocal,
      undefined,
      { code: 'E0515', line: 4 },
    ),
    recap(
      'Rc::ptr_eq compares identity, == compares values; get_mut gives &mut only to a sole owner; try_unwrap returns the value if you are the last owner, else the Rc in Err.',
      'Rc::make_mut changes shared data with clone on write: in place when unshared, otherwise the Rc gets its own copy and others keep the old one.',
      'Cow<str> is Borrowed or Owned: return it when a function only sometimes changes its input; to_mut copies on first write, into_owned gives a String.',
      'A Borrowed Cow still follows the borrow rules: it cannot point at a local that is dropped (E0515).',
    ),
  ],
};
