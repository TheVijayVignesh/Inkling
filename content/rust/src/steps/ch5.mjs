// Rust Chapter 5 · Memory and smart pointers: rust-box-rc, rust-interior-mutability, rust-drop-raii. Facts follow the Rust Book ch. 15, the std
// docs (Box, Rc, Weak, Cell, RefCell, OnceCell, LazyLock since 1.80, Drop, mem) and the error index (E0072, E0594, E0368, E0509, E0040).
import { L, guess, explain, explainCE, explainPanic, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-box-rc': [book('ch15-01-box.html', 'Using Box<T> to point to data on the heap'), book('ch15-04-rc.html', 'Rc<T>, the reference counted smart pointer'), std('std/rc/struct.Weak.html', 'Weak'), errorCode('E0072', 'recursive type has infinite size')],
  'rust-interior-mutability': [book('ch15-05-interior-mutability.html', 'RefCell<T> and the interior mutability pattern'), std('std/cell/index.html', 'std::cell'), std('std/sync/struct.LazyLock.html', 'LazyLock (Rust 1.80)'), errorCode('E0594', 'assignment to a non-mutable place')],
  'rust-drop-raii': [book('ch15-03-drop.html', 'Running code on cleanup with the Drop trait'), std('std/mem/index.html', 'std::mem (take, replace, swap, forget)'), errorCode('E0040', 'explicit use of destructor method'), errorCode('E0509', 'moving out of a Drop type')],
};

// ---------------------------------------------------------------- rust-box-rc
export const boxSnippet = L(
  'use std::rc::{Rc, Weak};',
  'enum List { Cons(i32, Box<List>), Nil }',
  'use List::{Cons, Nil};',
  'fn sum(l: &List) -> i32 {',
  '    match l { Cons(v, rest) => v + sum(rest), Nil => 0 }',
  '}',
  'fn main() {',
  '    let list = Cons(1, Box::new(Cons(2, Box::new(Nil))));',
  '    let a = Rc::new(String::from("shared"));',
  '    let b = Rc::clone(&a);',
  '    let weak: Weak<String> = Rc::downgrade(&a);',
  '    println!("{} {} {}", sum(&list), Rc::strong_count(&a), weak.upgrade().is_some());',
  '    drop(a);',
  '    drop(b);',
  '    println!("{}", weak.upgrade().is_none());',
  '}',
);
const bxRecursive = L('enum List {', '    Cons(i32, List),', '    Nil,', '}', '', 'fn main() {', '    let _l = List::Nil;', '}');
const bxMutate = L('use std::rc::Rc;', '', 'fn main() {', '    let a = Rc::new(5);', '    *a += 1;', '    println!("{a}");', '}');

// ---------------------------------------------------------------- rust-interior-mutability
export const interiorSnippet = L(
  'use std::cell::{Cell, RefCell};',
  'use std::rc::Rc;',
  'struct Counter { hits: Cell<u32>, log: RefCell<Vec<String>> }',
  'impl Counter {',
  '    fn hit(&self, who: &str) {',
  '        self.hits.set(self.hits.get() + 1);',
  '        self.log.borrow_mut().push(who.to_string());',
  '    }',
  '}',
  'fn main() {',
  '    let c = Counter { hits: Cell::new(0), log: RefCell::new(vec![]) };',
  '    c.hit("a");',
  '    c.hit("b");',
  '    let shared = Rc::new(RefCell::new(vec![1]));',
  '    shared.borrow_mut().push(2);',
  '    println!("{} {:?} {:?}", c.hits.get(), c.log.borrow(), shared.borrow());',
  '}',
);
const imBorrow = L('use std::cell::RefCell;', '', 'fn main() {', '    let cell = RefCell::new(vec![1]);', '    let first = cell.borrow();', '    println!("start {}", first.len());', '    cell.borrow_mut().push(2);', '    println!("end");', '}');
const imField = L('struct Counter { n: u32 }', 'impl Counter {', '    fn bump(&self) {', '        self.n += 1;', '    }', '}', 'fn main() {', '    let c = Counter { n: 0 };', '    c.bump();', '    println!("{}", c.n);', '}');

// ---------------------------------------------------------------- rust-drop-raii
export const dropSnippet = L(
  'struct Guard(&\'static str);',
  '',
  'impl Drop for Guard {',
  '    fn drop(&mut self) {',
  '        println!("drop {}", self.0);',
  '    }',
  '}',
  '',
  'fn main() {',
  '    let _a = Guard("a");',
  '    let b = Guard("b");',
  '    {',
  '        let _c = Guard("c");',
  '        println!("inner");',
  '    }',
  '    drop(b);',
  '    println!("end");',
  '}',
);
const drHolder = L('struct Holder(String);', 'impl Drop for Holder {', '    fn drop(&mut self) {}', '}', '', 'fn main() {', '    let h = Holder(String::from("x"));', '    let s = h.0;', '    println!("{s}");', '}');
const drExplicit = L('struct Guard;', 'impl Drop for Guard {', '    fn drop(&mut self) { println!("drop"); }', '}', '', 'fn main() {', '    let g = Guard;', '    g.drop();', '}');

export default {
  // ------------------------------------------------------------ rust-box-rc
  'rust-box-rc': [
    guess(
      'A guess first. A list type contains another list directly. What happens when this is built?',
      bxRecursive,
      ['It builds', 'rustc rejects it: the type has infinite size (E0072)', 'It panics when run', 'It builds, with a warning'],
      1,
      'A `List` that holds a `List` that holds a `List`... has no size: the compiler cannot decide how much room one value needs, and says E0072, "recursive type has infinite size". Putting the inner list behind a pointer (`Box<List>`) gives it a fixed size, one pointer.',
      undefined,
      { error: { code: 'E0072', line: 1 } },
    ),
    explain(
      'Box: one value on the heap',
      '`Box::new(x)` moves x onto the heap and gives back a pointer to it, an owner like any other: when the Box goes out of scope, the heap memory is freed. It costs one pointer on the stack. Use it for a recursive type (`Cons(i32, Box<List>)`), for a value too big to copy around, or for `Box<dyn Trait>`. `*b` reads through it, and method calls dereference automatically.',
      L('fn main() {', '    let b = Box::new(41);', '    println!("{}", *b + 1);', '    let s = Box::new(String::from("heap"));', '    println!("{} {}", s.len(), s);', '}'),
      '42\n4 heap',
    ),
    explain(
      'Rc: shared ownership, counted',
      '`Rc<T>` (reference counted) lets several owners share one value: `Rc::clone(&a)` does not copy the data, it only adds one to a counter and gives another pointer. `Rc::strong_count(&a)` reads the count; each owner that goes out of scope subtracts one, and the value is freed when it reaches zero. An Rc gives read-only access (shared ownership and `&mut` do not mix; the next lesson shows the way around). It is for one thread only; Chapter 7 has `Arc`.',
      L('use std::rc::Rc;', '', 'fn main() {', '    let a = Rc::new(vec![1, 2, 3]);', '    println!("{}", Rc::strong_count(&a));', '    let b = Rc::clone(&a);', '    {', '        let _c = a.clone();', '        println!("{}", Rc::strong_count(&a));', '    }', '    println!("{} {}", Rc::strong_count(&b), b.len());', '}'),
      '1\n3\n2 3',
    ),
    explain(
      'Weak, and why cycles leak',
      'Counted ownership has a hole: if A holds an Rc to B and B holds an Rc to A, neither count reaches zero and both leak (safe, but a leak). `Weak<T>` is a non-owning pointer: `Rc::downgrade(&rc)` makes one, it does not keep the value alive, and `weak.upgrade()` gives `Some(Rc)` while the value still exists and `None` after it is gone. Parent-to-child links are usually Rc, child-to-parent links Weak.',
      L('use std::rc::{Rc, Weak};', '', 'struct Node {', '    name: String,', '    parent: Option<Weak<Node>>,', '}', '', 'fn main() {', '    let root = Rc::new(Node { name: "root".to_string(), parent: None });', '    let leaf = Node { name: "leaf".to_string(), parent: Some(Rc::downgrade(&root)) };', '    let p = leaf.parent.as_ref().unwrap().upgrade().unwrap();', '    println!("{} {} {}", leaf.name, p.name, Rc::weak_count(&root));', '}'),
      'leaf root 1',
    ),
    watch(
      'Follow the snippet. The list is a chain of Boxes, and `sum` recurses down it: 1 + 2 + 0 = 3. `a` is an Rc to a String; `Rc::clone(&a)` makes a second owner, so the strong count is 2 when it is read. The Weak pointer does not count, and `upgrade()` succeeds (true) while an owner is alive. After both owners are dropped the String is freed, so the second upgrade gives None.',
      '3 2 true\ntrue',
    ),
    gotcha(
      'An Rc gives shared, read-only access, because several owners might otherwise change the value at once. `*a += 1` is rejected with E0594, "cannot assign to data in an `Rc`". To change a shared value you need interior mutability (`Rc<RefCell<T>>`, next lesson) or exclusive ownership.',
      bxMutate,
      undefined,
      { code: 'E0594', line: 5 },
    ),
    recap(
      'Box<T> puts a value on the heap with a single owner; it makes recursive types possible (E0072 otherwise) and holds Box<dyn Trait>.',
      'Rc<T> shares ownership by counting: Rc::clone is cheap, strong_count reads it, the value is freed at zero; it is read-only (E0594).',
      'Weak<T> does not keep the value alive: upgrade() gives Option<Rc<T>>; two Rcs pointing at each other leak.',
      'Rc is single-threaded; the threaded version is Arc (Chapter 7).',
    ),
  ],

  // ------------------------------------------------------------ rust-interior-mutability
  'rust-interior-mutability': [
    guess(
      'A guess first. `Cell` allows changing a value through a shared reference. What does this program show?',
      L('use std::cell::Cell;', '', 'fn main() {', '    let c = Cell::new(5);', '    let d = &c;', '    d.set(d.get() + 1);', '    println!("{}", c.get());', '}'),
      ['5', '6', 'rustc rejects line 6: set needs &mut', 'It panics'],
      1,
      '`Cell<T>` moves values in and out (`get` copies, `set` replaces), so it never hands out a reference into itself, and that makes mutation through `&Cell` safe. The rule "no mutation through a shared reference" is relaxed on purpose, and the answer is 6.',
      '6',
    ),
    explain(
      'Cell and RefCell: changing through &self',
      'Normally `&T` means read-only. Interior mutability is the escape hatch for the cases where the rules are too strict: a type that changes through `&self`. `Cell<T>` is for small Copy values (`get`, `set`). `RefCell<T>` is for anything: `borrow()` gives a shared reference and `borrow_mut()` an exclusive one, and the borrowing rules are checked at run time. Breaking them is a panic, not a compile error, so you trade a compile-time guarantee for flexibility.',
      L('use std::cell::{Cell, RefCell};', '', 'fn main() {', '    let hits = Cell::new(0);', '    let log = RefCell::new(Vec::new());', '    for w in ["a", "b"] {', '        hits.set(hits.get() + 1);', '        log.borrow_mut().push(w);', '    }', '    println!("{} {:?}", hits.get(), log.borrow());', '}'),
      '2 ["a", "b"]',
    ),
    explain(
      'Rc<RefCell<T>>: shared and changeable',
      'Combine the two: `Rc` shares the value between owners, `RefCell` lets any of them change it. `Rc<RefCell<Vec<i32>>>` is the standard shape for a shared, mutable list in single-threaded code (the threaded version is `Arc<Mutex<T>>`). A mutable borrow lasts until its guard (the value `borrow_mut` returned) is dropped, which for a temporary is the end of the statement.',
      L('use std::cell::RefCell;', 'use std::rc::Rc;', '', 'fn main() {', '    let list = Rc::new(RefCell::new(vec![1]));', '    let other = Rc::clone(&list);', '    other.borrow_mut().push(2);', '    list.borrow_mut().push(3);', '    println!("{:?} {}", list.borrow(), Rc::strong_count(&list));', '}'),
      '[1, 2, 3] 2',
    ),
    explain(
      'Set once: OnceCell and LazyLock',
      '`OnceCell<T>` is a cell that can be filled exactly once: `set` returns Err with the new value if it was already full, and `get` gives an Option. `LazyLock<T>` (stable since Rust 1.80) computes a value the first time it is used and keeps it, which is how you write a lazily initialised global: `static CONFIG: LazyLock<String> = LazyLock::new(|| ...);`. Both are safe to use from `&self`.',
      L('use std::cell::OnceCell;', 'use std::sync::LazyLock;', '', 'static GREETING: LazyLock<String> = LazyLock::new(|| {', '    println!("computing");', '    "hello".to_string()', '});', '', 'fn main() {', '    let once = OnceCell::new();', '    println!("{:?} {:?}", once.set(1), once.set(2));', '    println!("{} {}", *GREETING, GREETING.len());', '    println!("{:?}", once.get());', '}'),
      'Ok(()) Err(2)\ncomputing\nhello 5\nSome(1)',
    ),
    watch(
      'Follow the snippet. Counter\'s method takes `&self`, yet changes its fields: `Cell` counts the hits (get and set), `RefCell` appends to the log through `borrow_mut()`. `shared` is an `Rc<RefCell<Vec>>`, changed through `borrow_mut` and read with `borrow`. In the println! the guards from `borrow()` are all shared, so they may coexist: 2 hits, a log of a and b, and the list [1, 2].',
      '2 ["a", "b"] [1, 2]',
    ),
    gotcha(
      'RefCell moves the borrow rules to run time: with a `borrow()` still alive, `borrow_mut()` panics with "already borrowed: BorrowMutError". `first` is a live shared borrow (it is used on line 6, and a guard lives until its scope ends), so the push on line 7 stops the program. The output printed before the panic stays. End the first borrow before the second begins (a block, `drop(first)`), or keep it short.',
      imBorrow,
      { panic: 'already borrowed', output: 'start 1' },
    ),
    recap(
      'Interior mutability changes a value through &self: Cell<T> (get/set, Copy values) and RefCell<T> (borrow/borrow_mut, any value).',
      'RefCell checks the borrowing rules at run time: breaking them is a panic (BorrowMutError), not a compile error.',
      'Rc<RefCell<T>> is shared, mutable data for one thread; OnceCell is set once, LazyLock (1.80) computes on first use.',
      'Without a Cell, assigning through &self is a compile error (E0594, E0368).',
    ),
  ],

  // ------------------------------------------------------------ rust-drop-raii
  'rust-drop-raii': [
    guess(
      'A guess first. Two variables own a value that prints when it is dropped. What does this program show?',
      L('struct G(&\'static str);', 'impl Drop for G {', '    fn drop(&mut self) { println!("drop {}", self.0); }', '}', '', 'fn main() {', '    let _x = G("x");', '    let _y = G("y");', '}'),
      ['drop x, then drop y', 'drop y, then drop x', 'Nothing: drop is never called automatically', 'rustc rejects it'],
      1,
      'Variables are dropped in the reverse order of their declaration when the scope ends: the last one made is the first one dropped, so a value can still use what was made before it. The `drop` method runs automatically at that point.',
      'drop y\ndrop x',
    ),
    explain(
      'Drop and RAII: cleanup tied to scope',
      'When a value goes out of scope Rust runs its `Drop::drop` and then drops its fields. This pattern, Resource Acquisition Is Initialisation, ties cleanup to the owner: files close, locks release and memory frees without a `finally`. Locals drop in reverse order of declaration; the fields of a struct drop in the order they are written (top to bottom). `drop(x)` (the function in the prelude) moves x in and lets it go early.',
      L('struct G(&\'static str);', 'impl Drop for G {', '    fn drop(&mut self) { println!("drop {}", self.0); }', '}', 'struct Pair { _first: G, _second: G }', '', 'fn main() {', '    let _p = Pair { _first: G("1"), _second: G("2") };', '    let early = G("early");', '    drop(early);', '    println!("end");', '}'),
      'drop early\nend\ndrop 1\ndrop 2',
    ),
    explain(
      'Taking a value out: mem::take, replace, swap, forget',
      'You cannot move a field out of a borrowed struct, but you can swap something in. `std::mem::take(&mut x)` returns the old value and leaves the type\'s default; `mem::replace(&mut x, new)` returns the old value and puts new; `mem::swap(&mut a, &mut b)` exchanges two. `mem::forget(x)` skips the destructor: a leak, which is safe in Rust (so a Drop impl may never run). Never rely on drop for memory safety.',
      L('use std::mem;', '', 'fn main() {', '    let mut name = String::from("old");', '    let taken = mem::take(&mut name);', '    let mut a = 1;', '    let mut b = 2;', '    mem::swap(&mut a, &mut b);', '    let prev = mem::replace(&mut a, 10);', '    println!("{taken:?} {name:?} {a} {b} {prev}");', '}'),
      '"old" "" 10 1 2',
    ),
    explain(
      'let _x versus let _: when a guard is dropped',
      'A name that starts with an underscore is still a variable: `let _kept = G("kept");` holds the value until the end of the scope. The bare pattern `_` is not a name at all: `let _ = G("now");` binds nothing, so the value is dropped at once, on that line. Use `_name` when a guard (a lock, a timer, a file) must stay alive, and `_` only to throw a value away. `mem::ManuallyDrop<T>` wraps a value whose destructor then never runs unless you ask for it (like `forget`, but the value stays usable).',
      L('struct G(&\'static str);', 'impl Drop for G {', '    fn drop(&mut self) { println!("drop {}", self.0); }', '}', '', 'fn main() {', '    let _kept = G("kept");', '    let _ = G("now");', '    println!("end");', '}'),
      'drop now\nend\ndrop kept',
    ),
    explainCE(
      'A Drop type cannot be taken apart',
      'A struct with a Drop impl must be dropped whole, because `drop` might use any of its fields. So moving a field out, `let s = h.0;`, is rejected with E0509, "cannot move out of type `Holder`, which implements the `Drop` trait". Take it with `mem::take`, clone it, or borrow it.',
      drHolder,
      { code: 'E0509', line: 8 },
    ),
    watch(
      'Follow the snippet. `_a` and `b` are made, then an inner block makes `_c` and shows inner. At the closing brace of the block `_c` goes out of scope and shows drop c. `drop(b)` moves b into drop, which lets it go at once: drop b, before end is shown. At the end of main the only thing left is `_a`: drop a. Each Guard was dropped exactly once.',
      'inner\ndrop c\ndrop b\nend\ndrop a',
    ),
    gotcha(
      'You may not call `drop` as a method: `g.drop()` is E0040, "explicit use of destructor method", because the value would then be dropped a second time at the end of its scope. To release a value early use the function `drop(g)`, which takes ownership; or end its scope with a block.',
      drExplicit,
      undefined,
      { code: 'E0040', line: 8 },
    ),
    recap(
      'A value\'s Drop::drop runs when its owner goes out of scope; locals drop in reverse order, struct fields top to bottom.',
      'RAII: files, locks and memory are released by the owner going away; drop(x) releases early, mem::forget skips the destructor (a safe leak).',
      'mem::take, replace and swap move a value out of a place that cannot be moved from.',
      'x.drop() is E0040; moving a field out of a Drop type is E0509.',
    ),
  ],
};
