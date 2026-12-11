// Deferred item D-8 · rust-sync-deep: relocking on one thread, poisoning and recovery, Condvar with a predicate. Facts follow the std docs
// (Mutex, TryLockError, PoisonError, Condvar) and the error index (E0277). Every program is compiled and run by the build; a deadlock cannot
// be run, so try_lock stands in for the second lock() call.
import { L, guess, explain, watch, gotcha, recap, book, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-sync-deep': [std('std/sync/struct.Mutex.html', 'Mutex (lock, try_lock, poisoning)'), std('std/sync/struct.Condvar.html', 'Condvar'), book('ch16-03-shared-state.html', 'Shared-state concurrency'), errorCode('E0277', 'trait bound not satisfied')],
};

export const syncDeepSnippet = L(
  'use std::sync::{Arc, Condvar, Mutex};',
  'use std::thread;',
  'fn main() {',
  '    let m = Arc::new(Mutex::new(0));',
  '    let g = m.lock().unwrap();',
  '    println!("{}", m.try_lock().is_err());',
  '    drop(g);',
  '    let m2 = Arc::clone(&m);',
  '    let _ = thread::spawn(move || { let _g = m2.lock().unwrap(); panic!("boom"); }).join();',
  '    println!("{}", m.lock().unwrap_or_else(|e| e.into_inner()));',
  '    let pair = Arc::new((Mutex::new(false), Condvar::new()));',
  '    let p2 = Arc::clone(&pair);',
  '    thread::spawn(move || { *p2.0.lock().unwrap() = true; p2.1.notify_one(); });',
  '    let g = pair.1.wait_while(pair.0.lock().unwrap(), |r| !*r).unwrap();',
  '    println!("{}", *g);',
  '}',
);
export const syncDeepSnippetSpec = { output: 'true\n0\ntrue', panic: 'boom', exit: 0 };
export const sdGuardSend = L('use std::sync::Mutex;', 'use std::thread;', 'fn main() {', '    let m = Mutex::new(0);', '    thread::scope(|s| {', '        let g = m.lock().unwrap();', '        s.spawn(move || println!("{}", *g));', '    });', '}');

export default {
  'rust-sync-deep': [
    guess(
      'A guess first. A lock is held by `g` on this thread, and the same mutex is asked again with `try_lock`, which never waits. What does this program show?',
      L('use std::sync::Mutex;', '', 'fn main() {', '    let m = Mutex::new(1);', '    let g = m.lock().unwrap();', '    println!("{}", m.try_lock().is_err());', '    drop(g);', '    println!("{}", m.try_lock().is_ok());', '}'),
      ['true, then true', 'false, then true', 'It hangs', 'true, then false'],
      0,
      'While `g` is alive the mutex is locked, so `try_lock` fails at once (an `Err`) instead of waiting. After `drop(g)` it succeeds. A plain second `m.lock()` on the same thread would wait for a lock that this very thread holds: the std docs say it might deadlock or panic, and nothing says which, so never rely on it.',
      'true\ntrue',
    ),
    explain(
      'Locking twice on one thread',
      'A deadlock needs no second thread: `lock()` while the same thread already holds the guard waits for itself. The usual way it happens is a guard that lives longer than you think, such as `let g = m.lock().unwrap();` followed by a call to a helper that locks `m` again. `try_lock()` shows the situation without hanging: it returns `Err(TryLockError::WouldBlock)` when the lock is held and `Err(Poisoned(..))` when it is poisoned. Fix a self-deadlock by shortening the guard, or by passing the data the helper needs instead of the mutex.',
      L('use std::sync::{Mutex, TryLockError};', '', 'fn main() {', '    let m = Mutex::new(5);', '    let g = m.lock().unwrap();', '    match m.try_lock() {', '        Err(TryLockError::WouldBlock) => println!("would block"),', '        _ => println!("other"),', '    }', '    drop(g);', '    println!("{}", *m.lock().unwrap());', '}'),
      'would block\n5',
    ),
    explain(
      'Poisoning, and taking the data anyway',
      'When a thread panics while it holds a guard, the mutex is marked poisoned: the data may be half-updated. Every later `lock()` returns `Err(PoisonError)`, and `.unwrap()` on it panics too, so one panic spreads. The error still holds the guard: `e.into_inner()` gives it back when you decide the data is usable (or you can check it and repair it). `m.is_poisoned()` asks without locking, and `clear_poison()` resets the flag. Poison is a warning, not a lock: a poisoned mutex can be locked again.',
      L('use std::sync::{Arc, Mutex};', 'use std::thread;', '', 'fn main() {', '    let m = Arc::new(Mutex::new(1));', '    let m2 = Arc::clone(&m);', '    let _ = thread::spawn(move || {', '        let mut g = m2.lock().unwrap();', '        *g += 1;', '        panic!("boom");', '    }).join();', '    println!("{}", m.is_poisoned());', '    let n = *m.lock().unwrap_or_else(|e| e.into_inner());', '    println!("{n}");', '}'),
      { output: 'true\n2', panic: 'boom', exit: 0 },
    ),
    explain(
      'Condvar: sleep until the data says go',
      'A `Condvar` pairs with a `Mutex`: a thread that must wait for a condition locks the mutex, checks the condition, and calls `wait`, which releases the lock and sleeps until another thread calls `notify_one` or `notify_all`. The condition lives in the mutex data (a queue, a flag), never in the notification. `wait_while(guard, |data| condition_not_met)` is the loop done for you, and it also survives spurious wakeups, where `wait` returns for no reason. Here the consumer waits for the queue to have an item.',
      L('use std::sync::{Arc, Condvar, Mutex};', 'use std::thread;', 'fn main() {', '    let q = Arc::new((Mutex::new(Vec::new()), Condvar::new()));', '    let q2 = Arc::clone(&q);', '    let p = thread::spawn(move || {', '        for i in 1..=3 { q2.0.lock().unwrap().push(i); q2.1.notify_one(); }', '    });', '    let mut sum = 0;', '    for _ in 0..3 {', '        let mut g = q.1.wait_while(q.0.lock().unwrap(), |d| d.is_empty()).unwrap();', '        sum += g.remove(0);', '    }', '    p.join().unwrap();', '    println!("{sum}");', '}'),
      '6',
    ),
    explain(
      'A notification is not remembered',
      'If `notify_one` runs when nobody is waiting, it is simply lost: a Condvar keeps no count. That is why the condition belongs in the data. A waiter that arrives late finds the flag already set and `wait_while` returns at once without sleeping. The reverse mistake, waiting without checking the flag first, can sleep forever on a notification that already happened.',
      L('use std::sync::{Condvar, Mutex};', '', 'fn main() {', '    let pair = (Mutex::new(false), Condvar::new());', '    let (m, cv) = &pair;', '    *m.lock().unwrap() = true;', '    cv.notify_one();', '    let g = cv.wait_while(m.lock().unwrap(), |ready| !*ready).unwrap();', '    println!("{}", *g);', '}'),
      'true',
    ),
    watch(
      'Follow the snippet. While `g` is held, `try_lock` fails (true); after `drop(g)` a thread locks and panics, which poisons the mutex, yet `unwrap_or_else(|e| e.into_inner())` still reads the value, 0. The last part has a worker set a flag and notify; the main thread waits with `wait_while` until the flag is true, and prints it. If the flag is set before the wait starts, the wait returns at once.',
      syncDeepSnippetSpec,
    ),
    gotcha(
      'A `MutexGuard` belongs to the thread that locked. It is not `Send`, because some systems require the unlock to happen on the locking thread. Moving a guard into `spawn` is E0277, "`MutexGuard<\'_, i32>` cannot be sent between threads safely". Lock inside the new thread, or send the data (a clone, a value) instead.',
      sdGuardSend,
      undefined,
      { code: 'E0277', line: 7 },
    ),
    recap(
      'Locking a mutex twice on one thread waits for yourself (deadlock or panic, unspecified): shorten the guard; try_lock shows WouldBlock without hanging.',
      'A panic while holding a guard poisons the mutex: lock() gives Err, and e.into_inner() still gives the guard when the data is usable.',
      'Condvar wait releases the lock and sleeps; keep the condition in the mutex data and use wait_while, because notifications are not remembered and wakeups can be spurious.',
      'A MutexGuard is not Send: do not move it into another thread (E0277).',
    ),
  ],
};
