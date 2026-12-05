// Rust Chapter 5 · Memory and smart pointers: checks for rust-box-rc, rust-interior-mutability, rust-drop-raii. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { boxSnippet, interiorSnippet, dropSnippet } from '../steps/ch5.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// box-rc
const treeBad = L('enum Tree {', '    Leaf(i32),', '    Node(Tree, Tree),', '}', '', 'fn main() {', '    let _t = Tree::Leaf(1);', '}');
const treeFix = L('enum Tree { Leaf(i32), Node(Tree, Tree) }', 'fn sum(t: &Tree) -> i32 {', '    match t { Tree::Leaf(n) => *n, Tree::Node(a, b) => sum(a) + sum(b) }', '}', 'fn main() {', '    let t = Tree::Node(Box::new(Tree::Leaf(1)), Box::new(Tree::Leaf(2)));', '    println!("{}", sum(&t));', '}');
const rcField = L('use std::rc::Rc;', '', 'struct Point { x: i32 }', '', 'fn main() {', '    let p = Rc::new(Point { x: 1 });', '    p.x = 5;', '    println!("{}", p.x);', '}');
const rcCount = (body) => L('use std::rc::Rc;', 'fn main() {', ...body.map((l) => '    ' + l), '}');
// interior
const imField = L('struct Tally { total: u32 }', 'impl Tally {', '    fn add(&self, k: u32) {', '        self.total = self.total + k;', '    }', '}', 'fn main() {', '    let t = Tally { total: 0 };', '    t.add(2);', '    println!("{}", t.total);', '}');
const cellBump = L('use std::cell::Cell;', 'struct Counter { n: Cell<u32> }', 'impl Counter {', '    fn bump(&self) {', '        self.n += 1;', '    }', '}', 'fn main() {', '    let c = Counter { n: Cell::new(0) };', '    c.bump();', '    println!("{}", c.n.get());', '}');
const refcellProg = (body) => L('use std::cell::RefCell;', 'fn main() {', '    let c = RefCell::new(vec![1]);', ...body.map((l) => '    ' + l), '}');
// drop
const guardDef = ['struct G(&\'static str);', 'impl Drop for G {', '    fn drop(&mut self) { println!("drop {}", self.0); }', '}'];
const dropProg = (...body) => L(...guardDef, 'fn main() {', ...body.map((l) => '    ' + l), '}');
const explicitDrop = L('struct Guard(u32);', 'impl Drop for Guard {', '    fn drop(&mut self) { println!("released {}", self.0); }', '}', 'fn main() {', '    let g = Guard(7);', '    g.drop();', '    println!("end");', '}');
const dropField = L('struct Wrapper(String);', 'impl Drop for Wrapper {', '    fn drop(&mut self) { println!("bye"); }', '}', 'fn main() {', '    let w = Wrapper(String::from("data"));', '    let inner = w.0;', '    println!("{inner}");', '}');

export default [
  // ------------------------------------------------------------ rust-box-rc
  {
    concept: 'rust-box-rc',
    lesson: {
      mentalModel:
        'Box<T> puts a value on the heap with one owner and frees it when it goes out of scope; it makes recursive types possible (otherwise E0072, infinite size) and holds Box<dyn Trait>. Rc<T> shares ownership by counting: Rc::clone only adds one to the count, strong_count reads it, the value is freed when it reaches zero, and access is read-only (E0594 on assignment). Weak<T> does not keep the value alive: upgrade() gives Option<Rc<T>>, and two Rcs that point at each other leak. Rc is single-threaded; Arc is the threaded version.',
      snippet: boxSnippet,
      gotcha: 'An Rc is shared and read-only: assigning through it is E0594; use Rc<RefCell<T>> to change a shared value.',
    },
    questions: [
      po('a', 1, 'Rc::clone adds an owner, and dropping one removes it. What does this program show?', rcCount(['let a = Rc::new(String::from("x"));', 'let b = Rc::clone(&a);', 'println!("{}", Rc::strong_count(&a));', 'drop(b);', 'println!("{}", Rc::strong_count(&a));']), ['The count starts at 1 for the first owner.', 'drop gives one owner up.']),
      mcq(
        'b',
        2,
        q('rustc rejects this type (E0072). On which line does it report the recursive type?', treeBad),
        ['Line 1, the enum', 'Line 3, the Node variant', 'Line 7, the Leaf', 'Line 6, main'],
        0,
        ['The error names the type as a whole.', 'The recursion is inside, but the report is at the declaration.'],
        { checks: [rejects(treeBad, 'E0072', 1)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a field of an Rc cannot be assigned. Which error code does it report? (Answer like E0000.)', rcField),
        ['E0594'],
        'text',
        ['The message says it cannot assign to data in an Rc.', 'The number is for "assignment to a non-mutable place".'],
        { checks: [rejects(rcField, 'E0594', 7)] },
      ),
      po('d', 2, 'A Weak pointer does not keep the value alive. What does this program show?', L('use std::rc::Rc;', '', 'fn main() {', '    let a = Rc::new(5);', '    let w = Rc::downgrade(&a);', '    println!("{:?}", w.upgrade());', '    drop(a);', '    println!("{:?}", w.upgrade());', '}'), ['While a lives, upgrade gives Some.', 'After the last owner is dropped, there is nothing to upgrade to.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0072). Which one line should change so that it shows 3?',
        treeFix,
        [1],
        { line: 1, text: 'enum Tree { Leaf(i32), Node(Box<Tree>, Box<Tree>) }' },
        '3',
        ['A value cannot contain itself, only a pointer to one.', 'main already builds the nodes with Box::new.'],
      ),
      fb('f', 3, 'Fill the blank with the method that adds a second owner without copying the data.', rcCount(['let a = Rc::new(vec![1, 2]);', 'let b = Rc::___(&a);', 'println!("{} {}", Rc::strong_count(&b), b.len());']), [['clone']], '2 2', ['It is cheap: only a counter changes.', 'The same name as the copying method of other types.']),
      multi(
        'g',
        3,
        'Each snippet is inside fn main with `use std::rc::Rc;`. For which does it print 2?',
        ['let a = Rc::new(1); let _b = Rc::clone(&a); println!("{}", Rc::strong_count(&a));', 'let a = Rc::new(1); let b = a.clone(); drop(b); println!("{}", Rc::strong_count(&a));', 'let a = Rc::new(1); let _w = Rc::downgrade(&a); println!("{}", Rc::strong_count(&a));', 'let a = Rc::new(1); let _w1 = Rc::downgrade(&a); let _w2 = Rc::downgrade(&a); println!("{}", Rc::weak_count(&a));', 'let a = Rc::new(1); let (_b, _c) = (a.clone(), a.clone()); println!("{}", Rc::strong_count(&a));'],
        [0, 3],
        ['Weak pointers are counted separately from owners.', 'A clone that has been dropped no longer counts.'],
        {
          checks: [
            { code: rcCount(['let a = Rc::new(1);', 'let _b = Rc::clone(&a);', 'println!("{}", Rc::strong_count(&a));']), output: '2' },
            { code: rcCount(['let a = Rc::new(1);', 'let b = a.clone();', 'drop(b);', 'println!("{}", Rc::strong_count(&a));']), output: '1' },
            { code: rcCount(['let a = Rc::new(1);', 'let _w = Rc::downgrade(&a);', 'println!("{}", Rc::strong_count(&a));']), output: '1' },
            { code: rcCount(['let a = Rc::new(1);', 'let _w1 = Rc::downgrade(&a);', 'let _w2 = Rc::downgrade(&a);', 'println!("{}", Rc::weak_count(&a));']), output: '2' },
            { code: rcCount(['let a = Rc::new(1);', 'let (_b, _c) = (a.clone(), a.clone());', 'println!("{}", Rc::strong_count(&a));']), output: '3' },
          ],
        },
      ),
      po(
        'h',
        4,
        'Two nodes hold an Rc to each other. What does this program show? (Node prints dropped when it is dropped.)',
        L('use std::cell::RefCell;', 'use std::rc::Rc;', '', 'struct Node {', '    next: RefCell<Option<Rc<Node>>>,', '}', 'impl Drop for Node {', '    fn drop(&mut self) { println!("dropped"); }', '}', '', 'fn main() {', '    let a = Rc::new(Node { next: RefCell::new(None) });', '    let b = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&a))) });', '    *a.next.borrow_mut() = Some(Rc::clone(&b));', '    println!("{} {}", Rc::strong_count(&a), Rc::strong_count(&b));', '}'),
        ['Each node is owned by its own variable and by the other node.', 'When main ends each count falls by one, and a value is dropped only when its count reaches zero.'],
      ),
    ],
  },

  // ------------------------------------------------------------ rust-interior-mutability
  {
    concept: 'rust-interior-mutability',
    lesson: {
      mentalModel:
        'Interior mutability changes a value through &self. Cell<T> moves Copy values in and out (get, set) and never hands out a reference; RefCell<T> hands out guards: borrow() (shared) and borrow_mut() (exclusive), with the borrowing rules checked at run time, so breaking them is a panic (BorrowMutError), not a compile error. Rc<RefCell<T>> is shared, mutable data for one thread (Arc<Mutex<T>> for threads). OnceCell is set once and LazyLock (1.80) computes on first use. Without a Cell, assigning through &self is E0594 (or E0368 for a Cell and +=).',
      snippet: interiorSnippet,
      gotcha: 'A live borrow() plus a borrow_mut() panics at run time ("already borrowed"): keep guards short.',
    },
    questions: [
      po('a', 1, 'Cell changes through a shared reference. What does this program show?', L('use std::cell::Cell;', '', 'fn bump(c: &Cell<i32>) {', '    c.set(c.get() * 2);', '}', '', 'fn main() {', '    let c = Cell::new(3);', '    bump(&c);', '    bump(&c);', '    println!("{}", c.get());', '}'), ['The function only has &Cell, yet changes it.', 'Each call doubles the value.']),
      mcq(
        'b',
        2,
        q('What happens when this program runs? (c is a RefCell holding a vector.)', refcellProg(['let first = c.borrow();', 'println!("start {}", first.len());', 'c.borrow_mut().push(2);', 'println!("end");'])),
        ['It shows start 1 and end', 'rustc rejects line 5', 'It shows start 1 and then panics', 'It shows nothing'],
        2,
        ['The shared guard `first` is still alive when borrow_mut is called.', 'RefCell checks the rules while the program runs.'],
        { checks: [{ code: refcellProg(['let first = c.borrow();', 'println!("start {}", first.len());', 'c.borrow_mut().push(2);', 'println!("end");']), panic: 'already borrowed', output: 'start 1' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a field is assigned through &self. Which error code does it report? (Answer like E0000.)', imField),
        ['E0594'],
        'text',
        ['The message says it cannot assign to a field behind a & reference.', 'The code is the one for assigning to something not mutable.'],
        { checks: [rejects(imField, 'E0594', 4)] },
      ),
      po('d', 2, 'Two handles share one RefCell. What does this program show?', L('use std::cell::RefCell;', 'use std::rc::Rc;', '', 'fn main() {', '    let a = Rc::new(RefCell::new(0));', '    let b = Rc::clone(&a);', '    *a.borrow_mut() += 5;', '    *b.borrow_mut() += 10;', '    println!("{} {}", a.borrow(), Rc::strong_count(&b));', '}'), ['Both handles reach the same number.', 'Two owners hold the Rc.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0368: += cannot be applied to a Cell). Which one line should change so that it shows 1?',
        cellBump,
        [5],
        { line: 5, text: '        self.n.set(self.n.get() + 1);' },
        '1',
        ['A Cell is changed with its own methods.', 'Read the old value, then store the new one.'],
      ),
      fb('f', 3, 'Fill the blank with the method that gives exclusive access to the vector inside the RefCell.', refcellProg(['c.___().push(2);', 'println!("{:?}", c.borrow());']), [['borrow_mut']], '[1, 2]', ['The method for changing the contents.', 'It is the counterpart of borrow.']),
      multi(
        'g',
        3,
        'With `let c = RefCell::new(vec![1]);` which of these snippets panic at run time?',
        ['let a = c.borrow_mut(); let b = c.borrow_mut(); println!("{} {}", a.len(), b.len());', 'let a = c.borrow(); let b = c.borrow(); println!("{} {}", a.len(), b.len());', 'c.borrow_mut().push(2); c.borrow_mut().push(3); println!("{}", c.borrow().len());', 'let a = c.borrow(); let r = c.try_borrow_mut(); println!("{} {}", a.len(), r.is_err());', 'let a = c.borrow(); let b = c.borrow_mut(); println!("{} {}", a.len(), b.len());'],
        [0, 4],
        ['Several shared guards may coexist; an exclusive one needs to be alone.', 'try_borrow_mut returns a Result instead of panicking.'],
        {
          checks: [
            { code: refcellProg(['let a = c.borrow_mut();', 'let b = c.borrow_mut();', 'println!("{} {}", a.len(), b.len());']), panic: 'already borrowed' },
            { code: refcellProg(['let a = c.borrow();', 'let b = c.borrow();', 'println!("{} {}", a.len(), b.len());']), output: '1 1' },
            { code: refcellProg(['c.borrow_mut().push(2);', 'c.borrow_mut().push(3);', 'println!("{}", c.borrow().len());']), output: '3' },
            { code: refcellProg(['let a = c.borrow();', 'let r = c.try_borrow_mut();', 'println!("{} {}", a.len(), r.is_err());']), output: '1 true' },
            { code: refcellProg(['let a = c.borrow();', 'let b = c.borrow_mut();', 'println!("{} {}", a.len(), b.len());']), panic: 'already' },
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-drop-raii
  {
    concept: 'rust-drop-raii',
    lesson: {
      mentalModel:
        'When a value goes out of scope Rust runs its Drop::drop and then drops its fields: locals in reverse order of declaration, struct fields top to bottom. RAII ties cleanup (files, locks, memory) to the owner. drop(x) releases a value early, mem::forget skips the destructor (a safe leak, so never rely on Drop for safety), and mem::take, replace and swap move a value out of a place that cannot be moved from. Calling x.drop() is E0040 and moving a field out of a type with Drop is E0509.',
      snippet: dropSnippet,
      gotcha: 'x.drop() is E0040: release early with the function drop(x), which takes ownership.',
    },
    questions: [
      po('a', 1, 'Locals are dropped in reverse order. What does this program show?', dropProg('let _a = G("a");', 'let _b = G("b");', 'let _c = G("c");', 'println!("end");'), ['The last value made is dropped first.', '"end" is shown before any scope ends.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0040). On which line does it report the explicit call of the destructor?', explicitDrop),
        ['Line 2, the impl', 'Line 6, the let', 'Line 7, the call g.drop()', 'Line 8, the println!'],
        2,
        ['Which line writes .drop()?', 'The value would be dropped twice.'],
        { checks: [rejects(explicitDrop, 'E0040', 7)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a field is moved out of a type that implements Drop. Which error code does it report? (Answer like E0000.)', dropField),
        ['E0509'],
        'text',
        ['The message says it cannot move out of a type that implements the Drop trait.', 'It is not E0382: nothing was moved before.'],
        { checks: [rejects(dropField, 'E0509', 7)] },
      ),
      po('d', 2, 'mem::replace returns the old value. What does this program show?', L('use std::mem;', '', 'fn main() {', '    let mut slot = String::from("first");', '    let old = mem::replace(&mut slot, String::from("second"));', '    let taken = mem::take(&mut slot);', '    println!("{old} {taken} [{slot}]");', '}'), ['replace puts the new value in and returns the old.', 'take leaves an empty String behind.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0040). Which one line should change so that it shows released 7 and then end?',
        explicitDrop,
        [7],
        { line: 7, text: '    drop(g);' },
        'released 7\nend',
        ['The function drop takes the value.', 'The method form is not allowed.'],
      ),
      fb('f', 3, 'Fill the blank with the function that replaces the String with an empty one and gives back the old text.', L('use std::mem;', '', 'fn main() {', '    let mut s = String::from("abc");', '    let old = mem::___(&mut s);', '    println!("{old} [{s}]");', '}'), [['take']], 'abc []', ['It leaves the default value behind.', 'Four letters.']),
      multi(
        'g',
        3,
        'Each snippet is inside fn main (G prints "drop x" when it is dropped). Which snippets never print drop?',
        ['let g = G("x"); std::mem::forget(g);', 'let g = G("x"); drop(g);', 'let _ = G("x");', 'let g = std::mem::ManuallyDrop::new(G("x")); let _ = &g;', 'let _g = G("x");'],
        [0, 3],
        ['forget and ManuallyDrop both skip the destructor.', 'let _ = value drops the value at once.'],
        {
          checks: [
            { code: dropProg('let g = G("x");', 'std::mem::forget(g);', 'println!("end");'), output: 'end' },
            { code: dropProg('let g = G("x");', 'drop(g);', 'println!("end");'), output: 'drop x\nend' },
            { code: dropProg('let _ = G("x");', 'println!("end");'), output: 'drop x\nend' },
            { code: dropProg('let g = std::mem::ManuallyDrop::new(G("x"));', 'let _ = &g;', 'println!("end");'), output: 'end' },
            { code: dropProg('let _g = G("x");', 'println!("end");'), output: 'end\ndrop x' },
          ],
        },
      ),
    ],
  },
];
