// Deferred item D-6 · rust-generics-more: const generics, impl Trait argument versus a generic parameter, the cost of monomorphization.
// Facts follow the Rust Reference (generic parameters, impl trait), the Book (generics, performance of generics) and the error index (E0308).
// Every program is compiled and run by the build; sizes are those of the pinned 64-bit build machine.
import { L, guess, explain, watch, gotcha, recap, book, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-generics-more': [reference('items/generics.html', 'Generic parameters (const generics)'), reference('types/impl-trait.html', 'impl Trait'), book('ch10-01-syntax.html', 'Generic data types (performance)'), errorCode('E0308', 'mismatched types')],
};

export const genericsMoreSnippet = L(
  'use std::fmt::Display;',
  'fn sum<const N: usize>(a: [i32; N]) -> i32 { a.iter().sum() }',
  'fn same<T: Display>(a: T, b: T) -> String { format!("{a}{b}") }',
  'fn mixed(a: impl Display, b: impl Display) -> String { format!("{a}{b}") }',
  'fn size<T>() -> usize { std::mem::size_of::<T>() }',
  'fn main() {',
  '    println!("{} {}", sum([1, 2, 3]), sum([10; 5]));',
  '    println!("{} {}", same(1, 2), mixed(1, "x"));',
  '    println!("{} {}", size::<u8>(), size::<(u64, u8)>());',
  '}',
);
export const gmSameBad = L('use std::fmt::Display;', 'fn same<T: Display>(a: T, b: T) -> String { format!("{a}{b}") }', 'fn main() {', '    println!("{}", same(1, "x"));', '}');

export default {
  'rust-generics-more': [
    guess(
      'A guess first. `N` is a number that the compiler works out from the type of the argument. What does this program show?',
      L('fn sum<const N: usize>(a: [i32; N]) -> i32 {', '    a.iter().sum()', '}', '', 'fn main() {', '    println!("{} {}", sum([1, 2, 3]), sum([10; 5]));', '}'),
      ['6 50', '6 10', 'rustc rejects it: the two arrays have different lengths', 'rustc rejects it: N has no value'],
      0,
      'A `const N: usize` parameter is a generic over a value, here a length. Each call fixes `N` from its argument, 3 for the first array and 5 for the second, so the same function accepts arrays of any length and adds them up: 6 and 50. Before const generics, such a function had to take a slice.',
      '6 50',
    ),
    explain(
      'Const generics: a number in the type',
      'A const parameter makes a value part of the type: `Buf<4>` and `Buf<16>` are different types, and inside the code `N` can be used like a constant (`[0; N]`; arithmetic on `N` inside a type, like `[u8; N + 1]`, is not stable). The array type `[T; N]` is the built-in example. Use it when the size is fixed at compile time and you want no heap and no run-time check: a ring buffer of 64 bytes, a matrix `Matrix<2, 3>`. The length can be given with the turbofish (`Buf::<4>`) or inferred from an annotation.',
      L('struct Buf<const N: usize> {', '    data: [u8; N],', '}', '', 'impl<const N: usize> Buf<N> {', '    fn new() -> Self { Buf { data: [0; N] } }', '    fn cap(&self) -> usize { N }', '}', '', 'fn main() {', '    let a = Buf::<4>::new();', '    let b: Buf<16> = Buf::new();', '    println!("{} {} {}", a.cap(), b.cap(), a.data.len());', '}'),
      '4 16 4',
    ),
    explain(
      'impl Trait in an argument versus a type parameter',
      '`fn f(a: impl Display)` is shorthand for a generic parameter you do not name: `fn f<T: Display>(a: T)`. The difference shows when there are two arguments. With one parameter `T` both arguments must have that one type; with an `impl Trait` on each argument, every argument is its own anonymous type. Choose a named parameter when types must match, when the body needs to name the type (`Vec<T>`), or when the caller should be able to write `f::<u8>(..)`. Otherwise `impl Trait` reads better.',
      L('use std::fmt::Display;', '', 'fn same<T: Display>(a: T, b: T) -> String { format!("{a}{b}") }', 'fn mixed(a: impl Display, b: impl Display) -> String { format!("{a}{b}") }', '', 'fn main() {', '    println!("{} {}", same(1, 2), mixed(1, "x"));', '    println!("{}", mixed(2.5, \'c\'));', '}'),
      '12 1x\n2.5c',
    ),
    explain(
      'What monomorphization costs',
      'Generics are free at run time because the compiler writes one specialised copy of the function for every type it is used with (monomorphization). That is not free at build time or in the program size: `size::<u8>` and `size::<u16>` are two compiled functions, and a large generic function used with twenty types is twenty large functions, which makes binaries bigger and compiles slower. The copy knows its type, so `size_of::<T>()` is a constant in each. `dyn Trait` is the other trade: one copy, an indirect call.',
      L('fn size<T>(_: &T) -> usize {', '    std::mem::size_of::<T>()', '}', '', 'fn main() {', '    println!("{} {} {}", size(&1u8), size(&1u32), size(&[0u16; 4]));', '}'),
      '1 4 8',
    ),
    explain(
      'Keeping the generic part thin',
      'When a function is generic only for convenience, make the generic shell tiny and move the real work into a plain inner function, so that only the shell is copied per type. The standard library does this everywhere: `fs::read(path)` takes `P: AsRef<Path>` and passes `path.as_ref()` to one non-generic function. The caller gets the flexibility of accepting `&str`, `String` and `PathBuf`, and the compiler builds the body once.',
      L('use std::path::Path;', '', 'fn len_of<P: AsRef<Path>>(p: P) -> usize {', '    fn inner(p: &Path) -> usize {', '        p.as_os_str().len()', '    }', '    inner(p.as_ref())', '}', '', 'fn main() {', '    println!("{} {}", len_of("a/b"), len_of(String::from("xyz")));', '}'),
      '3 3',
    ),
    watch(
      'Follow the snippet. `sum` is called with a 3-element and a 5-element array, so `N` is 3 and 5, and the sums are 6 and 50. `same(1, 2)` uses one type for both arguments, and `mixed(1, "x")` mixes an integer and a string: 12 and 1x. The last line asks two instantiations for their size: a `u8` takes 1 byte; the pair of a `u64` and a `u8` takes 16, because the 8-byte number forces padding.',
      '6 50\n12 1x\n1 16',
    ),
    gotcha(
      'One type parameter means one type. `same<T: Display>(a: T, b: T)` fixes `T` from the first argument, an integer, and the second argument, a `&str`, does not fit: E0308, "mismatched types", with the note that all arguments must match the type of the first. Both arguments are `Display`, which is not enough: use two parameters or two `impl Display`.',
      gmSameBad,
      undefined,
      { code: 'E0308', line: 4 },
    ),
    recap(
      'const N: usize makes a value part of the type: [T; N], Buf<4> and Buf<16> are different types, and N can be used in the code as a constant.',
      'impl Trait in an argument is an unnamed type parameter: each such argument has its own type; a named T ties arguments together and can be written with the turbofish.',
      'Monomorphization gives one specialised copy per type: faster calls, but larger binaries and slower builds; dyn Trait is one copy with an indirect call.',
      'Keep the generic shell thin: accept AsRef or Into, then call one plain inner function.',
    ),
  ],
};
