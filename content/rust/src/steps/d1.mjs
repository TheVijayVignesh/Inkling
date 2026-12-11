// Deferred item D-1 · rust-variance-hrtb: variance and subtyping of lifetimes, T: 'a bounds, higher-ranked bounds (for<'a>).
// Facts follow the Rust Reference (subtyping and variance, trait and lifetime bounds), the Nomicon (subtyping and variance, HRTB) and the
// error index (E0597). Every program is compiled and run by the build.
import { L, guess, explain, watch, gotcha, recap, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-variance-hrtb': [reference('subtyping.html', 'Subtyping and variance'), reference('trait-bounds.html', 'Trait and lifetime bounds (higher-ranked)'), { title: 'The Rustonomicon: Higher-Rank Trait Bounds', url: 'https://doc.rust-lang.org/nomicon/hrtb.html' }, errorCode('E0597', 'borrowed value does not live long enough')],
};

export const varianceSnippet = L(
  'fn pick<\'a>(a: &\'a str, _b: &\'a str) -> &\'a str { a }',
  'fn apply<F>(f: F) -> usize',
  'where F: for<\'a> Fn(&\'a str) -> &\'a str {',
  '    let a = String::from(" hi ");',
  '    let n = f(&a).len();',
  '    let b = String::from(" there ");',
  '    n + f(&b).len()',
  '}',
  'fn keep<T: \'static + std::fmt::Debug>(t: T) -> Box<dyn std::fmt::Debug> { Box::new(t) }',
  'fn main() {',
  '    let local = String::from("local");',
  '    println!("{}", pick("literal", &local));',
  '    println!("{}", apply(|s| s.trim()));',
  '    println!("{:?} {:?}", keep(local), keep("lit"));',
  '}',
);
export const varOverwrite = L('fn overwrite<\'a>(slot: &mut &\'a str, s: &\'a str) {', '    *slot = s;', '}', 'fn main() {', '    let mut r: &\'static str = "static";', '    let local = String::from("temp");', '    overwrite(&mut r, &local);', '    println!("{r}");', '}');
export const varKeepLocal = L('fn keep<T: \'static + std::fmt::Debug>(t: T) -> Box<dyn std::fmt::Debug> {', '    Box::new(t)', '}', 'fn main() {', '    let local = String::from("temp");', '    println!("{:?}", keep(&local));', '}');

export default {
  'rust-variance-hrtb': [
    guess(
      'A guess first. One argument is a string literal, the other a reference to a local String, and the function wants both to have the same lifetime `\'a`. What happens?',
      L('fn pick<\'a>(a: &\'a str, _b: &\'a str) -> &\'a str { a }', '', 'fn main() {', '    let local = String::from("local");', '    let r = pick("literal", &local);', '    println!("{r}");', '}'),
      ['It builds and shows literal', 'rustc rejects it: the two lifetimes differ', 'rustc rejects it: a literal is not a &String', 'It builds and shows local'],
      0,
      'A literal is `&\'static str`, which lives longer than the borrow of `local`. Rust accepts a longer-lived reference wherever a shorter one is expected: `&\'long T` is a subtype of `&\'short T`. The compiler picks for `\'a` the shorter of the two, the borrow of `local`, and the literal is quietly shortened to fit.',
      'literal',
    ),
    explain(
      'Subtyping: a longer lifetime stands in for a shorter one',
      'Lifetimes have an order: `\'long: \'short` means "\'long outlives \'short", and then `&\'long T` can be used as `&\'short T`. Types that allow this are called covariant in their lifetime: `&\'a T`, `Vec<&\'a T>`, `Box<&\'a T>` and `Option<&\'a T>` all are. It is why you almost never write the shrinking down. The reverse is never allowed: nothing turns a short reference into a long one.',
      L('fn shrink<\'a>(s: &\'static str) -> &\'a str { s }', 'fn pick<\'a>(a: &\'a str, _b: &\'a str) -> &\'a str { a }', '', 'fn main() {', '    let local = String::from("local");', '    let r = shrink("static text");', '    println!("{} / {}", r, pick(r, &local));', '}'),
      'static text / static text',
    ),
    explain(
      '&mut T is invariant in T',
      'A shared `&\'a T` can shrink, but `&mut T` cannot be shrunk or stretched in its `T`: it is invariant. The reason is write access. If `&mut &\'static str` could be treated as `&mut &\'short str`, a function could store a short-lived reference into the slot, and the owner would keep a dangling `\'static` one. So behind `&mut` a lifetime must match exactly. `Cell<T>` and `RefCell<T>` are invariant for the same reason. Here `r` has no annotation, so its own lifetime is inferred short enough and everything fits.',
      L('fn overwrite<\'a>(slot: &mut &\'a str, s: &\'a str) {', '    *slot = s;', '}', '', 'fn main() {', '    let mut r = "static";', '    let local = String::from("temp");', '    overwrite(&mut r, &local);', '    println!("{r}");', '}'),
      'temp',
    ),
    explain(
      'T: \'a and T: \'static',
      'A bound `T: \'a` says: every reference inside `T` lives at least as long as `\'a`. `T: \'static` is the common case: `T` holds no borrow that can end, so it is safe to keep for as long as the program wants. `String`, `i32` and `&\'static str` satisfy it; a `&String` pointing at a local does not. It is what `thread::spawn` and `Box<dyn Trait>` (which means `dyn Trait + \'static`) ask for. It does not mean "lives forever": an owned `String` is `\'static` and is still freed when dropped.',
      L('use std::fmt::Debug;', '', 'fn keep<T: \'static + Debug>(t: T) -> Box<dyn Debug> {', '    Box::new(t)', '}', '', 'fn main() {', '    println!("{:?}", keep(String::from("owned")));', '    println!("{:?}", keep("literal"));', '}'),
      '"owned"\n"literal"',
    ),
    explain(
      'for<\'a>: a bound that holds for every lifetime',
      'Write `F: Fn(&str) -> &str` and the elision rules expand it to `F: for<\'a> Fn(&\'a str) -> &\'a str`, read "for every lifetime `\'a`, F takes a `&\'a str` and returns a `&\'a str`". That is a higher-ranked bound: F must work for borrows of any length, so the body may call it on one local and then on another. Spelling `for<\'a>` out is needed when no `Fn` sugar hides it, such as `for<\'a> &\'a T: IntoIterator<Item = &\'a u32>`: "a borrow of T of any length can be iterated".',
      L('fn total<T>(c: T) -> u32', 'where', '    for<\'a> &\'a T: IntoIterator<Item = &\'a u32>,', '{', '    let mut sum = 0;', '    for x in &c {', '        sum += *x;', '    }', '    sum', '}', '', 'fn main() {', '    println!("{}", total(vec![1, 2, 3]));', '}'),
      '6',
    ),
    watch(
      'Follow the snippet. `pick` gets a literal and a borrow of `local`; its lifetime is the shorter one, and it returns the literal. `apply` calls `f` on two different local Strings, which only works because `f` is bound by `for<\'a>`: " hi " trims to "hi" (2) and " there " to "there" (5), total 7. `keep(local)` moves the owned String in, which is `\'static`; the literal is too. Both print through Debug, with quotes.',
      'literal\n7\n"local" "lit"',
    ),
    gotcha(
      'The inferred lifetime was what let the earlier overwrite example build. Write the type out as `&\'static str` and `r` is promised to live forever, so `overwrite` must be given a `\'static` string: because `&mut` is invariant it cannot shrink, and `&local` is not. rustc reports E0597, "`local` does not live long enough", and points at the annotation that requires `\'static`.',
      varOverwrite,
      undefined,
      { code: 'E0597', line: 7 },
    ),
    recap(
      '&\'long T can be used as &\'short T (covariance): a literal fits where a shorter borrow is wanted, never the reverse.',
      '&mut T is invariant in T (and so are Cell and RefCell): behind &mut a lifetime must match exactly, or a short borrow could be stored in a long-lived slot.',
      'T: \'a means every reference inside T lives at least that long; T: \'static means T holds no borrow that can end (owned data is fine).',
      'for<\'a> means "for every lifetime": Fn(&str) -> &str already is one; write it out when a bound must hold for borrows of any length.',
    ),
  ],
};
