// Deferred item D-8 · checks for rust-sync-deep. See ch0a.mjs for the key rules.
// Programs that panic in a spawned thread are used only in non-predict checks, with { panic, exit: 0 }.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { syncDeepSnippet, syncDeepSnippetSpec, sdGuardSend } from '../steps/d8.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const mt = (...body) => L('use std::sync::{Condvar, Mutex};', 'fn main() {', ...body.map((l) => '    ' + l), '}');
const mt2 = (...body) => L('use std::sync::Mutex;', 'fn main() {', ...body.map((l) => '    ' + l), '}');

const poisonProg = (last) => L('use std::sync::{Arc, Mutex};', 'use std::thread;', 'fn main() {', '    let m = Arc::new(Mutex::new(1));', '    let m2 = Arc::clone(&m);', '    let _ = thread::spawn(move || {', '        let mut g = m2.lock().unwrap();', '        *g += 1;', '        panic!("boom");', '    })', '    .join();', ...last.map((l) => '    ' + l), '}');
const poisonBad = poisonProg(['let n = *m.lock().unwrap();', 'println!("{n}");']);
const poisonRecover = L('use std::sync::{Arc, Mutex};', 'use std::thread;', 'fn main() {', '    let m = Arc::new(Mutex::new(1));', '    let m2 = Arc::clone(&m);', '    let _ = thread::spawn(move || {', '        let mut g = m2.lock().unwrap();', '        *g += 1;', '        panic!("boom");', '    })', '    .join();', '    let n = *m.lock().unwrap_or_else(|e| e.into_inner());', '    println!("{n}");', '}');

export default [
  {
    concept: 'rust-sync-deep',
    lesson: {
      mentalModel:
        'Locks fail in three ways beyond the basics. Locking a mutex that this thread already holds waits for yourself (the docs say it may deadlock or panic): shorten the guard, or pass the data to the helper; try_lock shows it as Err(WouldBlock) without hanging. A panic while a guard is held poisons the mutex: lock() then returns Err(PoisonError), unwrap panics too, and e.into_inner() still gives the guard when the data is usable. A Condvar sleeps until another thread notifies, but notifications are not remembered and wakeups can be spurious, so the condition lives in the mutex data and the waiter uses wait_while (or a loop around wait). A MutexGuard is not Send.',
      snippet: syncDeepSnippet,
      verify: syncDeepSnippetSpec,
      gotcha: 'A MutexGuard is not Send: moving it into another thread is E0277; lock inside the new thread instead.',
    },
    questions: [
      po('a', 1, 'try_lock never waits. What does this program show?', mt2('let m = Mutex::new(1);', 'let g = m.lock().unwrap();', 'let during = m.try_lock().is_err();', 'drop(g);', 'let after = m.try_lock().is_err();', 'println!("{during} {after}");'), ['While g exists the lock is taken.', 'drop gives it back.']),
      mcq(
        'b',
        2,
        q('rustc rejects this program (E0277). Why?', sdGuardSend),
        ['A MutexGuard cannot be moved to another thread', 'Mutex is not Sync, so it cannot be shared with scoped threads', 'println! cannot be called from a spawned thread', 'The closure borrows m after it was locked'],
        0,
        ['Look at what the closure takes with move.', 'The mutex itself is fine to share by reference; the guard is the problem.'],
        { checks: [rejects(sdGuardSend, 'E0277', 7)] },
      ),
      sa(
        'c',
        2,
        q('The thread added 1 and then panicked while holding the lock; the main thread takes the guard out of the error. What number does this program print? (Answer with a number.)', poisonRecover),
        ['2'],
        'number',
        ['The thread changed the value before it panicked.', 'into_inner gives the guard, so the data is read as it was left.'],
        { checks: [{ code: poisonRecover, output: '2', panic: 'boom', exit: 0 }] },
      ),
      po('d', 2, 'A notification sent before anyone waits is lost, but the flag is not. What does this program show?', mt('let pair = (Mutex::new(false), Condvar::new());', 'let (m, cv) = &pair;', '*m.lock().unwrap() = true;', 'cv.notify_one();', 'let g = cv.wait_while(m.lock().unwrap(), |ready| !*ready).unwrap();', 'println!("{}", *g);'), ['wait_while checks the condition before it sleeps.', 'The condition is already met.']),
      fix(
        'e',
        3,
        'A worker thread panicked while holding the lock (the panic stands for a real crash and stays), and the main thread now panics too. Which one line should change so that the main thread still shows 2?',
        poisonBad,
        [12],
        { line: 12, text: '    let n = *m.lock().unwrap_or_else(|e| e.into_inner());' },
        { output: '2', panic: 'boom', exit: 0 },
        ['unwrap on an Err panics.', 'The error value still carries the guard.'],
        { },
      ),
      fb('f', 3, 'Fill the blank with the Condvar method that sleeps while a condition holds.', mt('let (m, cv) = (Mutex::new(true), Condvar::new());', 'let g = cv.___(m.lock().unwrap(), |ready| !*ready).unwrap();', 'println!("{}", *g);'), [['wait_while']], 'true', ['The closure says when to keep waiting.', 'The name joins wait with the word for a condition.']),
      multi(
        'g',
        3,
        'Each snippet is the body of fn main with Mutex imported. Which print true?',
        ['let m = Mutex::new(1); let _g = m.lock().unwrap(); println!("{}", m.try_lock().is_err());', 'let m = Mutex::new(1); let g = m.lock().unwrap(); println!("{}", m.try_lock().is_ok()); drop(g);', 'let m = Mutex::new(1); { let _g = m.lock().unwrap(); } println!("{}", m.try_lock().is_ok());', 'let m = Mutex::new(1); let g = m.lock().unwrap(); drop(g); println!("{}", m.try_lock().is_err());', 'let m = Mutex::new(1); println!("{}", m.is_poisoned());'],
        [0, 2],
        ['A guard lives until the end of its block, or until drop.', 'try_lock is Err only while the lock is held.'],
        {
          checks: [
            { code: mt2('let m = Mutex::new(1);', 'let _g = m.lock().unwrap();', 'println!("{}", m.try_lock().is_err());'), output: 'true' },
            { code: mt2('let m = Mutex::new(1);', 'let g = m.lock().unwrap();', 'println!("{}", m.try_lock().is_ok());', 'drop(g);'), output: 'false' },
            { code: mt2('let m = Mutex::new(1);', '{', '    let _g = m.lock().unwrap();', '}', 'println!("{}", m.try_lock().is_ok());'), output: 'true' },
            { code: mt2('let m = Mutex::new(1);', 'let g = m.lock().unwrap();', 'drop(g);', 'println!("{}", m.try_lock().is_err());'), output: 'false' },
            { code: mt2('let m = Mutex::new(1);', 'println!("{}", m.is_poisoned());'), output: 'false' },
          ],
        },
      ),
    ],
  },
];
