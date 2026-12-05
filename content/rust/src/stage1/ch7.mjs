// Rust Chapter 7 · Concurrency and async: checks for rust-threads, rust-sync, rust-send-sync, rust-async. See ch0a.mjs for the key rules.
// Predict programs print in a fixed order: results are collected by joining; the build runs each three times and requires identical output.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { threadsSnippet, syncSnippet, sendSnippet, asyncSnippet } from '../steps/ch7.mjs';

const main = (...lines) => L('fn main() {', ...lines.map((l) => '    ' + l), '}');
const q = (text, code) => `${text}\n${F(code)}`;

// threads
const thStr = L('use std::thread;', '', 'fn main() {', '    let name = String::from("Ada");', '    let h = thread::spawn(|| println!("hello {name}"));', '    h.join().unwrap();', '}');
const thProg = (...body) => L('use std::thread;', 'fn main() {', ...body.map((l) => '    ' + l), '}');
const thMsg = L('use std::thread;', '', 'fn main() {', '    let r = thread::spawn(|| { panic!("x"); }).join();', '    println!("{}", if r.is_err() { "Err" } else { "Ok" });', '}');
// sync
const syRc = L('use std::rc::Rc;', 'use std::thread;', '', 'fn main() {', '    let shared = Rc::new(String::from("data"));', '    let s2 = Rc::clone(&shared);', '    thread::spawn(move || println!("{s2}")).join().unwrap();', '    println!("{shared}");', '}');
const syLoopFix = L('use std::sync::{Arc, Mutex};', 'use std::thread;', '', 'fn main() {', '    let counter = Arc::new(Mutex::new(0));', '    let mut hs = vec![];', '    for _ in 0..3 {', '        hs.push(thread::spawn(move || { *counter.lock().unwrap() += 1; }));', '    }', '    for h in hs { h.join().unwrap(); }', '    println!("{}", *counter.lock().unwrap());', '}');
const syProg = (...body) => L('#![allow(unused_imports)]', 'use std::sync::{mpsc, Mutex};', 'fn main() {', ...body.map((l) => '    ' + l), '}');
// send/sync
const sdRc = L('use std::rc::Rc;', '', 'fn is_send<T: Send>(_t: &T) {}', '', 'fn main() {', '    let r = Rc::new(1);', '    is_send(&r);', '}');
const sdCell = L('use std::cell::Cell;', 'use std::sync::Arc;', 'use std::thread;', '', 'fn main() {', '    let c = Arc::new(Cell::new(1));', '    let c2 = Arc::clone(&c);', '    thread::spawn(move || c2.set(2)).join().unwrap();', '}');
const sdFix = L('use std::thread;', '', 'fn main() {', '    let r = std::rc::Rc::new(5);', '    let h = thread::spawn(move || println!("{}", r));', '    h.join().unwrap();', '}');
const sendProg = (ty) => L('#![allow(dead_code, unused_imports)]', 'use std::sync::{Arc, Mutex};', 'use std::cell::RefCell;', 'use std::rc::Rc;', 'fn is_send<T: Send>() {}', 'fn main() {', `    is_send::<${ty}>();`, '    println!("ok");', '}');
const atom = (...body) => L('use std::sync::atomic::{AtomicUsize, Ordering::SeqCst};', 'fn main() {', ...body.map((l) => '    ' + l), '}');
// async
const BO = ['use std::{future::Future, pin::pin, task::{Context, Poll, Waker}};', 'fn block_on<F: Future>(f: F) -> F::Output {', '    let mut f = pin!(f);', '    let mut cx = Context::from_waker(Waker::noop());', '    loop { if let Poll::Ready(v) = f.as_mut().poll(&mut cx) { return v; } }', '}'];
const asProg = (...rest) => L(...BO, ...rest);
const asBug = asProg('async fn one() -> u32 { 1 }', 'fn two() -> u32 { one().await + 1 }', 'fn main() { println!("{}", block_on(two())); }');
const asBug2 = asProg('async fn one() -> u32 { 1 }', 'fn two() -> u32 { one().await + 2 }', 'fn main() { println!("{}", block_on(two())); }');
const asG = (...r) => L('#![allow(dead_code)]', ...BO, ...r);
const asFix = asProg('async fn one() -> u32 { 1 }', 'fn two() -> u32 { one().await + 1 }', 'fn main() { println!("{}", block_on(async { 2 })); }');
const asKeep = asProg('async fn one() -> u32 { 1 }', 'fn two() -> u32 { one().await + 1 }', 'fn main() { println!("{}", block_on(one())); }');

export default [
  // ------------------------------------------------------------ rust-threads
  {
    concept: 'rust-threads',
    lesson: {
      mentalModel:
        'thread::spawn runs a closure on a new thread and returns a JoinHandle<T>; join() waits and gives Result<T, _>, an Err if the thread panicked (the panic ends only that thread). The closure must own what it uses, so move it in: borrowing into spawn is E0373. thread::scope starts threads that are joined before it returns, so they may borrow locals. The printing order of running threads is not fixed: collect results by joining and print in one place; when main returns the process ends.',
      snippet: threadsSnippet,
      gotcha: 'Keep the JoinHandle and join it: when main returns, any running thread is stopped.',
    },
    questions: [
      po('a', 1, 'Each thread returns a value, and join hands it back. What does this program show?', thProg('let a = thread::spawn(|| 2 + 3);', 'let b = thread::spawn(|| 10 * 2);', 'println!("{} {}", a.join().unwrap(), b.join().unwrap());'), ['join returns what the closure returned.', 'The values are printed in the order of the joins.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0373). On which line does it report the closure that may outlive main?', thStr),
        ['Line 4, where name is made', 'Line 6, the join', 'Line 5, the spawn', 'Line 1, the use'],
        2,
        ['Which line contains the closure given to spawn?', 'The closure borrows name from main.'],
        { checks: [rejects(thStr, 'E0373', 5)] },
      ),
      sa(
        'c',
        2,
        q('The thread panics. What does join() give back: Ok or Err? (Answer with the variant name.)', thMsg),
        ['Err'],
        'text',
        ['A panic ends the thread without a value.', 'The variant that means failure.'],
        { checks: [{ code: thMsg, output: 'Err', panic: 'x', exit: 0 }] },
      ),
      po('d', 2, 'A scoped thread may borrow a local. What does this program show?', thProg('let v = vec![1, 2, 3];', 'let total = thread::scope(|s| {', '    let h = s.spawn(|| v.iter().sum::<i32>());', '    h.join().unwrap()', '});', 'println!("{total} {}", v.len());'), ['The scoped thread reads v without taking it.', 'v is still usable afterwards.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0373). Which one line should change so that it shows hello Ada?',
        thStr,
        [5],
        { line: 5, text: '    let h = thread::spawn(move || println!("hello {name}"));' },
        'hello Ada',
        ['The thread may run for longer than main.', 'The closure has to own name.'],
      ),
      fb('f', 3, 'Fill the blank with the function that starts a thread.', thProg('let h = thread::___(move || 6 * 7);', 'println!("{}", h.join().unwrap());'), [['spawn']], '42', ['It is also the name of an egg-laying act.', 'The word means to start something running.']),
      multi(
        'g',
        3,
        'Each snippet is in fn main with `use std::thread;` and `let s = String::from("a");`. Which compile?',
        ['thread::spawn(move || println!("{s}")).join().unwrap();', 'thread::spawn(|| println!("{s}")).join().unwrap();', 'thread::spawn(move || println!("{s}")).join().unwrap(); println!("{s}");', 'thread::scope(|sc| { sc.spawn(|| println!("{s}")); }); println!("{s}");', 'let n = 5; thread::spawn(|| println!("{n}")).join().unwrap();'],
        [0, 3],
        ['A closure given to spawn must own what it uses.', 'A scope joins before it returns, so borrowing is allowed.'],
        {
          checks: [
            { code: thProg('let s = String::from("a");', 'thread::spawn(move || println!("{s}")).join().unwrap();'), output: 'a' },
            rejects(thProg('let s = String::from("a");', 'thread::spawn(|| println!("{s}")).join().unwrap();'), 'E0373', 4),
            rejects(thProg('let s = String::from("a");', 'thread::spawn(move || println!("{s}")).join().unwrap();', 'println!("{s}");'), 'E0382', 5),
            { code: thProg('let s = String::from("a");', 'thread::scope(|sc| { sc.spawn(|| println!("{s}")); });', 'println!("{s}");'), output: 'a\na' },
            rejects(thProg('let n = 5;', 'thread::spawn(|| println!("{n}")).join().unwrap();'), 'E0373', 4),
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-sync
  {
    concept: 'rust-sync',
    lesson: {
      mentalModel:
        'Arc<T> shares ownership across threads (Rc cannot cross: E0277); Mutex<T> lets one thread at a time reach the value, lock() returns a guard that releases the lock when dropped, and a panic while locked poisons it. mpsc channels move values between threads: send, recv, and iterating the receiver ends when every sender is dropped. RwLock is many readers or one writer; deadlock comes from taking locks in different orders. Clone the Arc for each thread: a moved Arc cannot be used by the next one (E0382).',
      snippet: syncSnippet,
      gotcha: 'A move in a loop takes the Arc once: clone it inside the loop (E0382 otherwise).',
    },
    questions: [
      po('a', 1, 'An Arc clone is moved into the thread. What does this program show?', L('use std::sync::Arc;', 'use std::thread;', '', 'fn main() {', '    let a = Arc::new(5);', '    let b = Arc::clone(&a);', '    let h = thread::spawn(move || *b + 1);', '    println!("{} {}", h.join().unwrap(), Arc::strong_count(&a));', '}'), ['The thread adds one to the shared 5.', 'When the thread has finished, its clone is gone.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report the Rc that cannot be sent?', syRc),
        ['Line 5, where the Rc is made', 'Line 6, where it is cloned', 'Line 8, the last println!', 'Line 7, the spawn'],
        3,
        ['Where does the Rc cross into another thread?', 'The closure captures s2 by move.'],
        { checks: [rejects(syRc, 'E0277', 7)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because an Rc is moved into a thread. Which error code does it report? (Answer like E0000.)', syRc),
        ['E0277'],
        'text',
        ['The message says Rc cannot be sent between threads safely.', 'It is the code for a trait bound that is not satisfied.'],
        { checks: [rejects(syRc, 'E0277', 7)] },
      ),
      po('d', 2, 'The receiver ends when every sender is gone. What does this program show?', L('use std::sync::mpsc;', 'use std::thread;', '', 'fn main() {', '    let (tx, rx) = mpsc::channel();', '    thread::spawn(move || {', '        for n in [3, 4, 5] { tx.send(n * 2).unwrap(); }', '    });', '    let total: i32 = rx.iter().sum();', '    println!("{total}");', '}'), ['The thread sends 6, 8 and 10.', 'iter stops when the sender is dropped at the end of the thread.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0382). Which one line should change so that it shows 3? (The replacement may hold two statements.)',
        syLoopFix,
        [8],
        { line: 8, text: '        let counter = Arc::clone(&counter); hs.push(thread::spawn(move || { *counter.lock().unwrap() += 1; }));' },
        '3',
        ['Each thread needs its own handle to the counter.', 'Make a clone before the move, inside the loop.'],
      ),
      fb('f', 3, 'Fill the blank with the method that waits for the lock and gives access to the value.', syProg('let m = Mutex::new(1);', '*m.___().unwrap() += 1;', 'println!("{}", m.lock().unwrap());'), [['lock']], '2', ['The method name is also what you do to a door.', 'It is shorter than unlock.']),
      multi(
        'g',
        3,
        'Each snippet is in fn main with `use std::sync::{mpsc, Mutex};`. Which print 3?',
        ['let (tx, rx) = mpsc::channel(); tx.send(1).unwrap(); tx.send(2).unwrap(); println!("{}", rx.recv().unwrap() + rx.recv().unwrap());', 'let (tx, rx) = mpsc::channel(); tx.send(3).unwrap(); println!("{}", rx.recv().unwrap());', 'let m = Mutex::new(1); *m.lock().unwrap() += 1; println!("{}", m.lock().unwrap());', 'let (tx, rx) = mpsc::channel(); tx.send(1).unwrap(); drop(tx); println!("{}", rx.iter().count());', 'let m = Mutex::new(0); for _ in 0..3 { *m.lock().unwrap() += 1; } println!("{}", m.lock().unwrap());'],
        [0, 1, 4],
        ['A channel hands values over in the order they were sent.', 'iter().count() counts the messages, not their sum.'],
        {
          checks: [
            { code: syProg('let (tx, rx) = mpsc::channel();', 'tx.send(1).unwrap();', 'tx.send(2).unwrap();', 'println!("{}", rx.recv().unwrap() + rx.recv().unwrap());'), output: '3' },
            { code: syProg('let (tx, rx) = mpsc::channel();', 'tx.send(3).unwrap();', 'println!("{}", rx.recv().unwrap());'), output: '3' },
            { code: syProg('let m = Mutex::new(1);', '*m.lock().unwrap() += 1;', 'println!("{}", m.lock().unwrap());'), output: '2' },
            { code: syProg('let (tx, rx) = mpsc::channel();', 'tx.send(1).unwrap();', 'drop(tx);', 'println!("{}", rx.iter().count());'), output: '1' },
            { code: syProg('let m = Mutex::new(0);', 'for _ in 0..3 { *m.lock().unwrap() += 1; }', 'println!("{}", m.lock().unwrap());'), output: '3' },
          ],
        },
      ),
      po(
        'h',
        4,
        'A lock guard lives as long as its statement, or the body of an if let. What does this program show?',
        L('use std::sync::Mutex;', '', 'fn main() {', '    let m = Mutex::new(vec![1, 2, 3]);', '    let a = m.lock().unwrap().len();', '    println!("{a} {}", m.try_lock().is_err());', '    if let Some(n) = m.lock().unwrap().pop() {', '        println!("{n} {}", m.try_lock().is_err());', '    }', '    println!("{}", m.try_lock().is_err());', '}'),
        ['try_lock().is_err() is true while some guard is still alive.', 'The guard in the head of the if let lives through the body, not beyond it.'],
      ),
    ],
  },

  // ------------------------------------------------------------ rust-send-sync
  {
    concept: 'rust-send-sync',
    lesson: {
      mentalModel:
        'Send means a value may move to another thread; Sync means &T may be shared between threads. Both are automatic: plain data has both, Rc has neither, Cell and RefCell are Send but not Sync, Mutex<T> is Sync, Arc<T> is Send and Sync when T is both, so Arc<Mutex<T>> and Arc<RwLock<T>> are the shapes for shared mutable state. The compiler checks the traits at spawn and scope, so data races are impossible in safe Rust (E0277 names the missing trait). Atomics change through &self with an Ordering: Relaxed for an isolated counter, Release/Acquire to publish data (a happens-before link), SeqCst when unsure.',
      snippet: sendSnippet,
      gotcha: 'Arc<RefCell<T>> is not thread-safe: RefCell is not Sync, so the closure is rejected (E0277); use Arc<Mutex<T>>.',
    },
    questions: [
      po('a', 1, 'An atomic changes through a shared reference. What does this program show?', atom('let a = AtomicUsize::new(5);', 'a.fetch_add(3, SeqCst);', 'println!("{}", a.load(SeqCst));', 'println!("{}", a.swap(1, SeqCst));', 'println!("{}", a.load(SeqCst));'), ['fetch_add changes the value in place.', 'swap returns the value it replaced.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). On which line does it report that Rc is not Send?', sdRc),
        ['Line 3, the function', 'Line 6, where the Rc is made', 'Line 7, the call', 'Line 1, the use'],
        2,
        ['Where is the Rc given to something that needs Send?', 'The call is where the bound is checked.'],
        { checks: [rejects(sdRc, 'E0277', 7)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because a Cell is shared between threads. Which error code does it report? (Answer like E0000.)', sdCell),
        ['E0277'],
        'text',
        ['The message says Cell cannot be shared between threads safely.', 'The same code as for Rc.'],
        { checks: [rejects(sdCell, 'E0277', 8)] },
      ),
      po('d', 2, 'compare_exchange changes the value only if it is what you expect. What does this program show?', atom('let a = AtomicUsize::new(1);', 'let first = a.compare_exchange(1, 5, SeqCst, SeqCst);', 'let second = a.compare_exchange(1, 9, SeqCst, SeqCst);', 'println!("{:?} {:?} {}", first, second, a.load(SeqCst));'), ['The first call finds 1 and stores 5.', 'The second call expects 1 but finds something else.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0277). Which one line should change so that it shows 5?',
        sdFix,
        [4],
        { line: 4, text: '    let r = std::sync::Arc::new(5);' },
        '5',
        ['The thread needs a pointer that is safe to send.', 'The thread-safe counted pointer is Arc.'],
      ),
      fb('f', 3, 'Fill the blank with the atomic method that adds to the value and returns the old one.', atom('let a = AtomicUsize::new(10);', 'let old = a.___(5, SeqCst);', 'println!("{} {}", old, a.load(SeqCst));'), [['fetch_add']], '10 15', ['It starts with the word fetch.', 'The operation is addition.']),
      multi(
        'g',
        3,
        'Which of these types are Send, so that a value can be moved to another thread?',
        ['i32', 'Rc<i32>', 'Arc<Mutex<i32>>', 'RefCell<i32>', '*const i32'],
        [0, 2, 3],
        ['Rc counts its owners without atomics.', 'RefCell can be moved, but not shared.'],
        {
          checks: [
            { code: sendProg('i32'), output: 'ok' },
            rejects(sendProg('Rc<i32>'), 'E0277', 7),
            { code: sendProg('Arc<Mutex<i32>>'), output: 'ok' },
            { code: sendProg('RefCell<i32>'), output: 'ok' },
            rejects(sendProg('*const i32'), 'E0277', 7),
          ],
        },
      ),
    ],
  },

  // ------------------------------------------------------------ rust-async
  {
    concept: 'rust-async',
    lesson: {
      mentalModel:
        'A Future is a lazy state machine: poll returns Ready(value) or Pending, and an async fn returns a future without running its body. .await polls the inner future and yields to the caller when it is pending; it is allowed only inside async code (E0728), and a future you forget to await never runs (unused_must_use). The standard library defines Future, Context and Waker but no executor: a tiny block_on works from std (Waker::noop, 1.85), real programs use tokio or async-std. Do not block inside async code; futures moved across threads must be Send.',
      snippet: asyncSnippet,
      gotcha: 'await is only allowed in async functions and blocks (E0728).',
    },
    questions: [
      po('a', 1, 'block_on polls a future until it is ready. What does this program show?', asProg('async fn square(n: u32) -> u32 { n * n }', 'async fn both() -> u32 { square(3).await + square(4).await }', 'fn main() { println!("{}", block_on(both())); }'), ['Each await gives the value of the inner future.', 'Add the two squares.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0728). On which line does it report the await?', asBug),
        ['Line 7, the async fn', 'Line 8, the plain fn', 'Line 9, main', 'Line 1, the use'],
        1,
        ['Which function is not async?', 'await is used inside it.'],
        { checks: [rejects(asBug, 'E0728', 8)] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because await is used in a plain function. Which error code does it report? (Answer like E0000.)', asBug2),
        ['E0728'],
        'text',
        ['The message says await is only allowed inside async functions and blocks.', 'It is not E0277.'],
        { checks: [rejects(asBug2, 'E0728', 8)] },
      ),
      po('d', 2, 'A future that asks to be polled again costs polls. What does this program show?', L('use std::{future::Future, pin::{pin, Pin}, task::{Context, Poll, Waker}};', 'struct Wait(u8);', 'impl Future for Wait {', '    type Output = u8;', '    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<\'_>) -> Poll<u8> {', '        if self.0 == 0 { return Poll::Ready(9); }', '        self.0 -= 1;', '        cx.waker().wake_by_ref();', '        Poll::Pending', '    }', '}', 'fn main() {', '    let mut f = pin!(Wait(4));', '    let mut cx = Context::from_waker(Waker::noop());', '    let mut polls = 0;', '    let out = loop { polls += 1; if let Poll::Ready(v) = f.as_mut().poll(&mut cx) { break v; } };', '    println!("{out} after {polls} polls");', '}'), ['Each Pending counts down once.', 'The poll that finds zero is the last one.']),
      fix(
        'e',
        3,
        'rustc rejects this program (E0728). Which one line should change so that it shows 2?',
        asBug,
        [8],
        { line: 8, text: 'async fn two() -> u32 { one().await + 1 }' },
        '2',
        ['await needs an async context.', 'Add one keyword before fn.'],
        {},
      ),
      fb('f', 3, 'Fill the blank so that the program waits for the inner future and shows 5.', asProg('async fn five() -> u32 { 5 }', 'async fn run() -> u32 { five().___ }', 'fn main() { println!("{}", block_on(run())); }'), [['await']], '5', ['It is the keyword the lesson wrote after each inner call.', 'It follows a dot.']),
      multi(
        'g',
        3,
        'Each snippet is in fn main, with the lesson\'s block_on and `async fn say() { println!("hello"); }` defined. Which print hello?',
        ['let f = async { println!("hello"); }; block_on(f);', 'let _f = async { println!("hello"); };', 'block_on(async { println!("hello"); });', 'let _x = say();', 'block_on(say());'],
        [0, 2, 4],
        ['Creating a future does not run it.', 'Only polling runs the body.'],
        {
          checks: [
            { code: asG('async fn say() { println!("hello"); }', 'fn main() { let f = async { println!("hello"); }; block_on(f); let _ = say; }'), output: 'hello' },
            { code: asG('async fn say() { println!("hello"); }', 'fn main() { let _f = async { println!("hello"); }; let _ = say; println!("end"); }'), output: 'end' },
            { code: asG('async fn say() { println!("hello"); }', 'fn main() { block_on(async { println!("hello"); }); let _ = say; }'), output: 'hello' },
            { code: asG('async fn say() { println!("hello"); }', 'fn main() { let _x = say(); println!("end"); }'), output: 'end' },
            { code: asG('async fn say() { println!("hello"); }', 'fn main() { block_on(say()); }'), output: 'hello' },
          ],
        },
      ),
    ],
  },
];

