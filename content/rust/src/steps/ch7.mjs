// Rust Chapter 7 · Concurrency and async: rust-threads, rust-sync, rust-send-sync, rust-async. Facts follow the Rust Book ch. 16 and 17, the std docs
// (thread, sync, atomic, future, task) and the Async Book; codes from the error index (E0373, E0382, E0277, E0728). Every program prints in a fixed
// order (results are collected by joining, or the printing happens in one place). tokio and async-std are reading-only (offline build, std only):
// the async examples use a tiny block_on built from std (Waker::noop is stable since 1.85).
import { L, guess, explain, explainCE, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-threads': [book('ch16-01-threads.html', 'Using threads to run code simultaneously'), std('std/thread/fn.scope.html', 'thread::scope'), errorCode('E0373', 'closure may outlive the current function')],
  'rust-sync': [book('ch16-03-shared-state.html', 'Shared-state concurrency'), book('ch16-02-message-passing.html', 'Using message passing'), std('std/sync/struct.Mutex.html', 'Mutex'), errorCode('E0277', 'Rc cannot be sent between threads')],
  'rust-send-sync': [book('ch16-04-extensible-concurrency-sync-and-send.html', 'Extensible concurrency with Send and Sync'), std('std/sync/atomic/index.html', 'std::sync::atomic'), std('std/marker/trait.Send.html', 'Send and Sync')],
  'rust-async': [book('ch17-00-async-await.html', 'Fundamentals of async programming'), { title: 'The Async Book', url: 'https://rust-lang.github.io/async-book/' }, std('std/future/trait.Future.html', 'Future'), errorCode('E0728', 'await outside async')],
};

// ---------------------------------------------------------------- rust-threads
export const threadsSnippet = L(
  'use std::thread;',
  '',
  'fn main() {',
  '    let name = String::from("worker");',
  '    let h = thread::spawn(move || {',
  '        let n: u32 = (1..=4).sum();',
  '        format!("{name} sum {n}")',
  '    });',
  '    let mut v = vec![1, 2, 3];',
  '    thread::scope(|s| {',
  '        s.spawn(|| println!("len {}", v.len()));',
  '    });',
  '    v.push(4);',
  '    println!("{} {:?}", h.join().unwrap(), v);',
  '}',
);
const thNoMove = L('use std::thread;', '', 'fn main() {', '    let v = vec![1, 2, 3];', '    let h = thread::spawn(|| println!("{:?}", v));', '    h.join().unwrap();', '}');

// ---------------------------------------------------------------- rust-sync
export const syncSnippet = L(
  'use std::sync::{mpsc, Arc, Mutex};',
  'use std::thread;',
  '',
  'fn main() {',
  '    let counter = Arc::new(Mutex::new(0));',
  '    let mut hs = vec![];',
  '    for _ in 0..4 {',
  '        let c = Arc::clone(&counter);',
  '        hs.push(thread::spawn(move || { *c.lock().unwrap() += 1; }));',
  '    }',
  '    for h in hs { h.join().unwrap(); }',
  '    let (tx, rx) = mpsc::channel();',
  '    thread::spawn(move || { for i in 1..=3 { tx.send(i * i).unwrap(); } });',
  '    let got: Vec<i32> = rx.iter().collect();',
  '    println!("{} {:?}", *counter.lock().unwrap(), got);',
  '}',
);
const syLoop = L('use std::sync::{Arc, Mutex};', 'use std::thread;', '', 'fn main() {', '    let counter = Arc::new(Mutex::new(0));', '    let mut hs = vec![];', '    for _ in 0..2 {', '        hs.push(thread::spawn(move || { *counter.lock().unwrap() += 1; }));', '    }', '    for h in hs { h.join().unwrap(); }', '}');

// ---------------------------------------------------------------- rust-send-sync
export const sendSnippet = L(
  'use std::sync::atomic::{AtomicUsize, Ordering};',
  'use std::sync::{Arc, RwLock};',
  'use std::thread;',
  'fn is_send<T: Send>() {}',
  'fn is_sync<T: Sync>() {}',
  'fn main() {',
  '    is_send::<String>();',
  '    is_sync::<Arc<RwLock<i32>>>();',
  '    let hits = Arc::new(AtomicUsize::new(0));',
  '    let mut hs = vec![];',
  '    for _ in 0..4 {',
  '        let h = Arc::clone(&hits);',
  '        hs.push(thread::spawn(move || { h.fetch_add(1, Ordering::Relaxed); }));',
  '    }',
  '    for h in hs { h.join().unwrap(); }',
  '    println!("{}", hits.load(Ordering::SeqCst));',
  '}',
);
const sdRefCell = L('use std::cell::RefCell;', 'use std::sync::Arc;', 'use std::thread;', '', 'fn main() {', '    let shared = Arc::new(RefCell::new(0));', '    let s2 = Arc::clone(&shared);', '    thread::spawn(move || { *s2.borrow_mut() += 1; }).join().unwrap();', '}');

// ---------------------------------------------------------------- rust-async
export const asyncSnippet = L(
  'use std::future::Future;',
  'use std::pin::pin;',
  'use std::task::{Context, Poll, Waker};',
  'async fn add(a: u32, b: u32) -> u32 { a + b }',
  'async fn run() -> u32 {',
  '    let x = add(1, 2).await;',
  '    add(x, 10).await',
  '}',
  'fn block_on<F: Future>(f: F) -> F::Output {',
  '    let mut f = pin!(f);',
  '    let mut cx = Context::from_waker(Waker::noop());',
  '    loop { if let Poll::Ready(v) = f.as_mut().poll(&mut cx) { return v; } }',
  '}',
  'fn main() {',
  '    println!("{}", block_on(run()));',
  '}',
);
const asAwait = L('async fn two() -> u32 { 2 }', '', 'fn one() -> u32 {', '    two().await + 1', '}', '', 'fn main() {', '    println!("{}", one());', '}');
const asUnused = L('async fn work() -> u32 { 1 }', '', 'fn main() {', '    work();', '    println!("done");', '}');

export default {
  // ------------------------------------------------------------ rust-threads
  'rust-threads': [
    guess(
      'A guess first. A thread panics, and the main thread joins it. What does this program show on its standard output?',
      L('use std::thread;', '', 'fn main() {', '    let h = thread::spawn(|| {', '        panic!("oops");', '    });', '    println!("{}", h.join().is_err());', '}'),
      ['The program crashes with no output', 'true', 'false', 'rustc rejects it'],
      1,
      'A panic only ends the thread it happens in. The panic message goes to standard error, and `join()` returns an `Err` carrying the panic, so `is_err()` is true and the main thread carries on. You choose what to do with a failed thread; unwrapping the join result would panic the main thread too.',
      'true',
      { panic: 'oops', exit: 0 },
    ),
    explain(
      'spawn and join',
      '`thread::spawn(closure)` starts a new operating-system thread running the closure, and returns a `JoinHandle<T>` straight away: the two threads now run at the same time. `handle.join()` waits for the thread to finish and returns its result as `Result<T, _>`. The order in which two running threads print is up to the operating system and can differ every run, so a program whose output must be fixed collects the results and prints them in one place.',
      L('use std::thread;', '', 'fn main() {', '    let hs: Vec<_> = (1..=3).map(|n| thread::spawn(move || n * n)).collect();', '    let mut out = vec![];', '    for h in hs { out.push(h.join().unwrap()); }', '    println!("{:?}", out);', '}'),
      '[1, 4, 9]',
    ),
    explainCE(
      'move: the thread may outlive the function',
      'A spawned thread can run for as long as the program, so its closure must own everything it uses. Without `move`, the closure borrows `v` from main, and rustc cannot know that main outlives the thread: E0373, "closure may outlive the current function, but it borrows `v`". Add `move` to give the closure its own value; if the main thread still needs `v`, clone it first, or share it with Arc (next lesson).',
      thNoMove,
      { code: 'E0373', line: 5 },
    ),
    explain(
      'Scoped threads borrow locals',
      '`thread::scope(|s| { ... })` starts threads that are guaranteed to end before the scope does, so they may borrow the local variables around it, with no `move` and no Arc. Everything spawned with `s.spawn` is joined automatically when the scope closes. It is the simplest way to split work over borrowed data, as long as you do not need the thread to outlive the function.',
      L('use std::thread;', '', 'fn main() {', '    let data = [1, 2, 3, 4];', '    let (left, right) = data.split_at(2);', '    let mut sums = (0, 0);', '    thread::scope(|s| {', '        s.spawn(|| sums.0 = left.iter().sum::<i32>());', '        s.spawn(|| sums.1 = right.iter().sum::<i32>());', '    });', '    println!("{:?}", sums);', '}'),
      '(3, 7)',
    ),
    watch(
      'Follow the snippet. `h` starts a thread that owns `name` (moved in), computes 1+2+3+4 and returns a String; main keeps going. `thread::scope` starts a second thread that borrows `v` without moving it, and the scope waits for it, so "len 3" is printed before the scope returns. Then main pushes 4 (the borrow is over) and joins `h`, which hands back "worker sum 10".',
      'len 3\nworker sum 10 [1, 2, 3, 4]',
    ),
    gotcha(
      'The main thread and a spawned thread run at the same time, so `join()` is how you wait for one. Forgetting it is a classic bug, and this snippet has it: nothing makes main wait, so it returns while the worker is still sleeping, the process ends, and the worker\'s line is lost. The sleep only makes the loss show on every run; without a join the order is not guaranteed either way. To fix it, keep the JoinHandle and call `join().unwrap()` before main returns (or use a scope, which joins for you).',
      L('use std::thread;', 'use std::time::Duration;', '', 'fn main() {', '    thread::spawn(|| {', '        thread::sleep(Duration::from_millis(300));', '        println!("worker done");', '    });', '    println!("main done");', '}'),
      'main done',
    ),
    recap(
      'thread::spawn runs a closure on a new thread and returns a JoinHandle; join() waits and gives Result<T, _>.',
      'The closure must own what it uses (move); borrowing into spawn is E0373. thread::scope allows borrows because it joins before returning.',
      'A panic ends only its thread; join() returns Err. Output order between running threads is not fixed: collect results and print in one place.',
      'When main returns, the process ends: join what you need.',
    ),
  ],

  // ------------------------------------------------------------ rust-sync
  'rust-sync': [
    guess(
      'A guess first. A reference-counted pointer is sent to another thread. What happens when this is built?',
      L('use std::rc::Rc;', 'use std::thread;', '', 'fn main() {', '    let r = Rc::new(1);', '    thread::spawn(move || println!("{r}")).join().unwrap();', '}'),
      ['It shows 1', 'rustc rejects line 6: Rc cannot be sent between threads (E0277)', 'It panics', 'It shows nothing'],
      1,
      '`Rc` counts its owners with a plain number that is not safe to change from two threads at once, so the compiler refuses to let an Rc cross a thread boundary: it does not implement `Send`. E0277, "`Rc<i32>` cannot be sent between threads safely". The thread-safe version is `Arc`.',
      undefined,
      { error: { code: 'E0277', line: 6 } },
    ),
    explain(
      'Arc<Mutex<T>>: shared and locked',
      '`Arc<T>` is `Rc` with an atomic counter, safe to share between threads. A `Mutex<T>` allows one thread at a time to reach the value inside: `lock()` waits for its turn and returns a guard (in a Result: it is an Err if another thread panicked while holding the lock, "poisoning"). The lock is released when the guard is dropped, so keep guards short-lived. Several threads share a Mutex by each holding an `Arc` clone.',
      L('use std::sync::{Arc, Mutex};', 'use std::thread;', '', 'fn main() {', '    let total = Arc::new(Mutex::new(0));', '    let hs: Vec<_> = (1..=3).map(|n| {', '        let t = Arc::clone(&total);', '        thread::spawn(move || { *t.lock().unwrap() += n; })', '    }).collect();', '    for h in hs { h.join().unwrap(); }', '    println!("{}", *total.lock().unwrap());', '}'),
      '6',
    ),
    explain(
      'Channels: send values instead of sharing',
      '`mpsc::channel()` (multiple producers, single consumer) gives a sender `tx` and a receiver `rx`. `tx.send(v)` hands a value over (and moves it), `rx.recv()` waits for the next one, and iterating `rx` ends when every sender has been dropped. Clone `tx` to have several producers. Message passing avoids locks: "do not communicate by sharing memory; share memory by communicating".',
      L('use std::sync::mpsc;', 'use std::thread;', '', 'fn main() {', '    let (tx, rx) = mpsc::channel();', '    let tx2 = tx.clone();', '    thread::spawn(move || tx.send("a").unwrap());', '    thread::spawn(move || tx2.send("b").unwrap());', '    let mut got: Vec<&str> = rx.iter().collect();', '    got.sort();', '    println!("{:?}", got);', '}'),
      '["a", "b"]',
    ),
    explain(
      'How long a lock guard lives',
      'A lock is held for as long as its guard exists, and a guard that is never named is a temporary: it lives to the end of the statement it is in. In `match m.lock().unwrap().pop() { ... }` that statement is the whole match, so every arm runs with the lock held, while `let last = m.lock().unwrap().pop();` lets go at the semicolon. The same rule applies to the head of `while let` and `if let`: the guard lives through the body. This is how a worker loop `while let Ok(job) = rx.lock().unwrap().recv() { job() }` runs its jobs one at a time. Take the value into a `let` first, or `drop(guard)`, before slow work.',
      L('use std::sync::Mutex;', '', 'fn main() {', '    let m = Mutex::new(vec![1, 2]);', '    match m.lock().unwrap().pop() {', '        Some(n) => println!("{n}: held {}", m.try_lock().is_err()),', '        None => {}', '    }', '    let last = m.lock().unwrap().pop();', '    println!("{last:?}: held {}", m.try_lock().is_err());', '}'),
      '2: held true\nSome(1): held false',
    ),
    explain(
      'RwLock, poisoning, deadlock, Condvar',
      '`RwLock<T>` allows many readers (`read()`) or one writer (`write()`), like `&` and `&mut` checked at run time. If a thread panics while holding a lock, the lock is poisoned and later `lock()` calls return Err (you may still take the data from the error). The danger of locks is deadlock: thread A holds lock 1 and waits for 2 while B holds 2 and waits for 1: both wait forever. Avoid it by taking locks in one fixed order, and by holding them briefly. A `Condvar` lets a thread sleep until another says a condition changed (reading only here).',
      L('use std::sync::{Arc, Mutex, RwLock};', 'use std::thread;', '', 'fn main() {', '    let cfg = RwLock::new(String::from("v1"));', '    println!("{} {}", cfg.read().unwrap(), cfg.read().unwrap());', '    *cfg.write().unwrap() = String::from("v2");', '    let m = Arc::new(Mutex::new(0));', '    let m2 = Arc::clone(&m);', '    let _ = thread::spawn(move || { let _g = m2.lock().unwrap(); panic!("boom"); }).join();', '    println!("{} {}", cfg.read().unwrap(), m.lock().is_err());', '}'),
      { output: 'v1 v1\nv2 true', panic: 'boom', exit: 0 },
    ),
    watch(
      'Follow the snippet. Four threads each add 1 to the shared counter: every one holds an Arc clone, and the lock guard `c.lock().unwrap()` is dropped at the end of its statement. After the joins the counter is 4. The second half sends the squares 1, 4 and 9 through a channel from a new thread; when that thread ends its sender is dropped, so `rx.iter()` finishes and `collect` gathers [1, 4, 9].',
      '4 [1, 4, 9]',
    ),
    gotcha(
      'A value moved into one thread is gone for the next. In the loop, `move` takes `counter` into the first thread; in the second round it is already moved: E0382, "value moved into closure here, in previous iteration of loop". Make a clone of the Arc inside the loop (`let c = Arc::clone(&counter);`) and move the clone.',
      syLoop,
      undefined,
      { code: 'E0382', line: 8 },
    ),
    recap(
      'Arc<T> shares ownership across threads (Rc cannot cross: E0277); Mutex<T> lets one thread at a time in; the guard releases the lock when dropped.',
      'mpsc channels move values between threads: send, recv, and iterating rx ends when all senders are dropped.',
      'RwLock is many readers or one writer; a panic while locked poisons the lock; deadlock comes from waiting on locks in different orders.',
      'Clone the Arc for each thread; a moved Arc cannot be used by the next one (E0382).',
    ),
  ],

  // ------------------------------------------------------------ rust-send-sync
  'rust-send-sync': [
    guess(
      'A guess first. A Cell is shared by two scoped threads. What happens when this is built?',
      L('use std::cell::Cell;', 'use std::thread;', '', 'fn main() {', '    let c = Cell::new(0);', '    thread::scope(|s| {', '        s.spawn(|| c.set(1));', '        s.spawn(|| c.set(2));', '    });', '}'),
      ['It builds and c ends as 2', 'It builds and c ends as 1 or 2', 'rustc rejects it: Cell cannot be shared between threads (E0277)', 'It panics'],
      2,
      'A `Cell` changes through `&self` with no locking, so two threads setting it at once would be a data race. The compiler stops it: `Cell<i32>` is not `Sync` (not safe to share by reference between threads), so the spawn is rejected with E0277. Safe Rust cannot data-race: it is enforced by the traits Send and Sync.',
      undefined,
      { error: { code: 'E0277', line: 7 } },
    ),
    explain(
      'Send and Sync: two marker traits',
      '`Send` means a value may be moved to another thread; `Sync` means a shared reference to it may be used from several threads (`T: Sync` is the same as `&T: Send`). They are auto traits: a type has them when all its fields do, and unsafe code can opt in or out. `thread::spawn` requires its closure to be `Send`, so a captured `Rc` (not Send) is rejected. You rarely write these traits; you read the error when a type lacks one. They rule out data races, not logic races or deadlocks: two threads can still take locks in the wrong order.',
      L('fn is_send<T: Send>() {}', 'fn is_sync<T: Sync>() {}', '', 'fn main() {', '    is_send::<String>();', '    is_sync::<String>();', '    is_send::<std::cell::RefCell<i32>>();', '    is_sync::<std::sync::Mutex<i32>>();', '    is_send::<std::sync::Arc<std::sync::Mutex<i32>>>();', '    println!("all four hold");', '}'),
      'all four hold',
    ),
    explainCE(
      'Which types are which',
      'Plain data (numbers, String, Vec of such) is both. `Rc<T>` is neither: its counter is not atomic. `Cell<T>` and `RefCell<T>` are Send but not Sync: you may move one to another thread, but not share it. `Mutex<T>` is Sync (when T is Send): the lock makes sharing safe. `Arc<T>` is Send and Sync when T is both, so `Arc<Mutex<T>>` and `Arc<RwLock<T>>` are the shapes for shared mutable state. Raw pointers are neither, which is why unsafe code must vouch for itself.',
      L('use std::rc::Rc;', '', 'fn is_send<T: Send>() {}', '', 'fn main() {', '    is_send::<Rc<i32>>();', '}'),
      { code: 'E0277', line: 6 },
    ),
    explain(
      'Atomics and memory ordering',
      'An atomic integer (`AtomicUsize`, `AtomicBool`...) can be changed through `&self` from many threads without a lock: `fetch_add`, `load`, `store`, `swap`, `compare_exchange`. Each takes an `Ordering`. `Relaxed` guarantees only that this one operation is indivisible. `Release` on a store and `Acquire` on a load that sees it make a "happens-before" link: everything the writer did before the store is visible to the reader after the load. `SeqCst` adds one global order over all SeqCst operations. It is the strongest, but not a cure: an algorithm that Acquire and Release cannot make correct is rarely fixed by it, so use it when you can name the global order you need.',
      L('use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};', 'use std::sync::Arc;', 'use std::thread;', '', 'fn main() {', '    let data = Arc::new(AtomicUsize::new(0));', '    let ready = Arc::new(AtomicBool::new(false));', '    let (d, r) = (Arc::clone(&data), Arc::clone(&ready));', '    let h = thread::spawn(move || {', '        d.store(42, Ordering::Relaxed);', '        r.store(true, Ordering::Release);', '    });', '    while !ready.load(Ordering::Acquire) { std::hint::spin_loop(); }', '    println!("{}", data.load(Ordering::Relaxed));', '    h.join().unwrap();', '}'),
      '42',
    ),
    watch(
      'Follow the snippet. `is_send::<String>()` and `is_sync::<Arc<RwLock<i32>>>()` are compile-time assertions: they build only because the types qualify. Four threads each add 1 to the shared AtomicUsize with `fetch_add`, with no lock. The joins make sure they have all finished, and the final `load` reads 4. Relaxed is enough for a counter because no other data depends on the order.',
      '4',
    ),
    gotcha(
      'The traits follow the types, so an `Arc` does not rescue a type that is not Sync. `Arc<RefCell<i32>>` can be cloned but the inside is not thread-safe: the closure that captures it is not Send, because `Arc<T>` is only Send when T is Sync. rustc rejects it with E0277, "`RefCell<i32>` cannot be shared between threads safely". Use `Arc<Mutex<i32>>`.',
      sdRefCell,
      undefined,
      { code: 'E0277', line: 8 },
    ),
    recap(
      'Send: may move to another thread. Sync: &T may be shared between threads. Both are automatic; Rc has neither, RefCell and Cell are Send only, Mutex<T> is Sync.',
      'Data races are impossible in safe Rust because the compiler checks these traits at spawn and scope (E0277 names the type that lacks one).',
      'Atomics change through &self with an Ordering: Relaxed for an isolated counter, Release/Acquire to publish data, SeqCst only when you need one global order.',
      'Arc<Mutex<T>> or Arc<RwLock<T>> is the shape for shared mutable state.',
    ),
  ],

  // ------------------------------------------------------------ rust-async
  'rust-async': [
    guess(
      'A guess first. An `async` block is created and never waited for. What does this program show?',
      L('fn main() {', '    let _later = async {', '        println!("hello");', '    };', '    println!("created");', '}'),
      ['hello, then created', 'created only', 'created, then hello', 'rustc rejects it'],
      1,
      'A future is lazy: creating one runs none of its code. It is a value describing work, and the work happens only when something polls it (which `.await` or an executor does). Nothing polls `_later`, so "hello" is never printed.',
      'created',
    ),
    explain(
      'A Future is a state machine that does nothing until polled',
      'A `Future` is a value with one method, `poll`, that either returns `Poll::Ready(value)` or `Poll::Pending`: "not yet, ask again". An `async fn` returns a future without running its body; the compiler turns the body into a state machine that remembers where it stopped. `.await` inside another async block polls the inner future and, if it is pending, gives control back up. So async code is cooperative: it hands over at each `.await`.',
      asyncSnippet,
      '13',
    ),
    explain(
      'Polling, Wakers and block_on',
      'Something must call `poll` in a loop: an executor. The standard library has none; it only defines `Future`, `Context` and `Waker`. When a future cannot finish it returns Pending after arranging for the waker in its `Context` to be called when it can progress, so the executor knows when to poll again. This hand-written future needs three polls (it asks to be woken twice); the loop is a minimal `block_on`. (`Waker::noop` is Rust 1.85; `pin!` fixes the future in place.)',
      L('use std::{future::Future, pin::{pin, Pin}, task::{Context, Poll, Waker}};', 'struct Twice(u8);', 'impl Future for Twice {', '    type Output = u8;', '    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<\'_>) -> Poll<u8> {', '        if self.0 == 0 { return Poll::Ready(7); }', '        self.0 -= 1;', '        cx.waker().wake_by_ref();', '        Poll::Pending', '    }', '}', 'fn main() {', '    let mut f = pin!(Twice(2));', '    let mut cx = Context::from_waker(Waker::noop());', '    let mut polls = 0;', '    let out = loop { polls += 1; if let Poll::Ready(v) = f.as_mut().poll(&mut cx) { break v; } };', '    println!("{out} after {polls} polls");', '}'),
      '7 after 3 polls',
    ),
    explain(
      'An un-awaited future is a bug',
      'Because futures are lazy, calling an async function and forgetting `.await` does nothing, and rustc warns with `unused_must_use`, "unused implementer of `Future` that must be used". The program compiles and runs, and the work never happens. The same warning protects you from forgetting to poll any future.',
      asUnused,
      { output: 'done', warnings: ['unused_must_use'] },
    ),
    explain(
      'Runtimes, blocking, Send (reading)',
      'Reading material, as the course builds offline. Real programs use a runtime crate such as tokio or smol for the executor, timers and async files and sockets (std has none, so you can choose). Never block the thread inside async code (a long computation, `std::thread::sleep`, a blocking read): it freezes every other task on that thread. A future moved between threads must be `Send`, so it cannot hold an `Rc` or a `MutexGuard` across an `.await`. Dropping a future cancels it at its last `.await`. Async closures (`async |x| ...`) are stable since 1.85; `Pin` promises a future will not move while polled.',
    ),
    watch(
      'Follow the snippet. `run()` returns a future without running; `block_on` pins it and polls it. Inside, `add(1, 2).await` polls the inner future, which finishes at once with 3, so x is 3; the second await gives 3 + 10 = 13. Nothing here ever returns Pending, so one poll finishes everything and `block_on` returns 13.',
      '13',
    ),
    gotcha(
      'The word `await` is only allowed inside an `async` function or block, because only those can hand control back at the await point. `one` is a plain function, so `two().await` is rejected with E0728, "`await` is only allowed inside `async` functions and blocks". Make `one` async (and await it in turn), or block on the future from sync code with an executor.',
      asAwait,
      undefined,
      { code: 'E0728', line: 4 },
    ),
    recap(
      'A Future is a lazy state machine: poll gives Ready(value) or Pending; an async fn returns one without running its body.',
      '.await polls the inner future and yields when it is pending; it is allowed only inside async code (E0728), and a future you forget to await never runs (unused_must_use).',
      'Std defines Future, Context and Waker but no executor: a tiny block_on works from std, real programs use a runtime such as tokio or smol.',
      'Do not block inside async code; futures moved across threads must be Send.',
    ),
  ],
};
