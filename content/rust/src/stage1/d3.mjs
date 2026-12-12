// Deferred item D-3 · checks for rust-async-deep. See ch0a.mjs for the key rules.
// Every program drives its futures with std only (Waker::noop, pin!), like the programs of rust-async.
import { L, F, po, mcq, multi, sa, fb, fix, rejects } from '../lib.mjs';
import { asyncDeepSnippet, adNotUnpin, adYield, adUse, adUseP } from '../steps/d3.mjs';

const q = (text, code) => `${text}\n${F(code)}`;
const body = (...lines) => lines.map((l) => '    ' + l);
const withYield = (...rest) => L(adUse, ...adYield, ...rest);
const withYieldP = (...rest) => L(adUseP, ...adYield, ...rest);
const CX = 'let mut cx = Context::from_waker(Waker::noop());';

const join2Lines = [
  'async fn task(name: &str, n: u32) { for i in 1..=n { println!("{name}{i}"); Yield(false).await; } }',
  'fn join2(a: impl Future<Output = ()>, b: impl Future<Output = ()>) {',
  '    let (mut a, mut b) = (pin!(a), pin!(b));',
  '    let (mut cx, mut done) = (Context::from_waker(Waker::noop()), [false; 2]);',
  '    while !(done[0] && done[1]) {',
  '        if !done[0] { done[0] = a.as_mut().poll(&mut cx).is_ready(); }',
  '        if !done[1] { done[1] = b.as_mut().poll(&mut cx).is_ready(); }',
  '    }',
  '}',
];
const joinBad = withYield(...join2Lines, 'fn main() { join2(async { task("a", 2).await; task("b", 2).await; }, async {}); }');
const keepLine = 'async fn keep() -> usize { let s = String::from("hello"); let r = &s; Yield(false).await; r.len() }';
const pinHole = withYieldP(keepLine, 'fn main() {', ...body('let mut f = Box::___(keep());', CX, 'println!("{:?}", f.as_mut().poll(&mut cx));', 'println!("{:?}", f.as_mut().poll(&mut cx));'), '}');
const unpinnedPoll = L('use std::{future::Future, task::{Context, Waker}};', 'async fn one() -> u32 { 1 }', 'fn main() {', '    let mut f = one();', '    let mut cx = Context::from_waker(Waker::noop());', '    let _ = f.poll(&mut cx);', '}');

const guardDefs = ['struct Guard;', 'impl Drop for Guard { fn drop(&mut self) { println!("cleanup"); } }', 'async fn job() { let _g = Guard; Yield(false).await; }'];
const jobProg = (...lines) => L('#![allow(unused_mut, unused_variables)]', adUseP, ...adYield, ...guardDefs, 'fn main() {', ...body(CX, ...lines, 'println!("end");'), '}');
const jobCancel = jobProg('let mut f = Box::pin(job());', 'let _ = f.as_mut().poll(&mut cx);', 'drop(f);');
const cancelShow = L(adUseP, ...adYield, 'struct Guard;', 'impl Drop for Guard { fn drop(&mut self) { println!("cleanup"); } }', 'async fn job() { let _g = Guard; println!("start"); Yield(false).await; println!("finished"); }', 'fn main() {', ...body('let mut f = Box::pin(job());', 'let _ = f.as_mut().poll(&mut Context::from_waker(Waker::noop()));', 'drop(f);', 'println!("cancelled");'), '}');

export default [
  {
    concept: 'rust-async-deep',
    lesson: {
      mentalModel:
        'A future is a state machine with one method: poll returns Ready(value) or Pending, and the next poll resumes where it stopped (a finished future must not be polled again). One .await runs a future to the end before the next line, so awaiting two tasks in a row is sequential; a join polls several futures in turn, each yielding at its awaits, which is concurrency on one thread (parallelism needs several threads). poll takes Pin<&mut Self> because a future may hold a reference into itself: pin! pins on the stack and Box::pin on the heap, and async futures are not Unpin (E0277 where Unpin is required). Dropping a future at an await cancels it: later code never runs and its locals are dropped, so a future is cancel safe only if nothing is lost that way.',
      snippet: asyncDeepSnippet,
      gotcha: 'An async future is not Unpin: Pin::new or an Unpin bound is E0277; use pin! or Box::pin.',
    },
    questions: [
      po('a', 1, 'A future that waits reports Pending, then Ready. What does this program show?', withYield('fn main() {', ...body(CX, 'let mut y = pin!(Yield(false));', 'println!("{} {}", y.as_mut().poll(&mut cx).is_pending(), y.as_mut().poll(&mut cx).is_pending());'), '}'), ['The first poll runs up to the first wait.', 'The second poll continues and finishes.']),
      mcq(
        'b',
        2,
        q('The future is polled once, which stops it at its await, and is then dropped. Which is true? (The program shows cleanup and then end.)', jobCancel),
        ['The locals alive at the await are dropped, and the code after it never runs', 'The rest of the function still runs before the drop', 'The future stays paused and can be polled again after the drop', 'Dropping an unfinished future is a compile error'],
        0,
        ['cleanup appears before end, so the guard was dropped by drop(f).', 'cleanup is printed by Drop for the guard.'],
        { checks: [{ code: jobCancel, output: 'cleanup\nend' }] },
      ),
      sa(
        'c',
        2,
        q('rustc rejects this program because the future is polled without being pinned. Which error code does it report? (Answer like E0000.)', unpinnedPoll),
        ['E0599'],
        'text',
        ['The message says no method named poll is found.', 'The method exists only on a pinned reference.'],
        { checks: [rejects(unpinnedPoll, 'E0599', 6)] },
      ),
      po('d', 2, 'Each Yield costs one extra poll. What does this program show?', withYield('fn main() {', ...body(CX, 'let mut f = pin!(async { Yield(false).await; Yield(false).await; 7 });', 'let mut polls = 0;', 'let out = loop {', '    polls += 1;', '    if let Poll::Ready(v) = f.as_mut().poll(&mut cx) { break v; }', '};', 'println!("{out} {polls}");'), '}'), ['Each Yield is Pending once.', 'The poll that finishes counts too.']),
      fix(
        'e',
        3,
        'This program should interleave the two tasks (a1 b1 a2 b2), but it runs one after the other. Which one line should change?',
        joinBad,
        [13],
        { line: 13, text: 'fn main() { join2(task("a", 2), task("b", 2)); }' },
        'a1\nb1\na2\nb2',
        ['Both tasks are awaited inside one async block.', 'join2 should receive two separate futures.'],
      ),
      fb('f', 3, 'Fill the blank with the function that puts a future on the heap and pins it.', pinHole, [['pin']], 'Pending\nReady(5)', ['The future may contain a reference into itself, so it must not move.', 'The type is Pin<Box<..>>.']),
      multi(
        'g',
        3,
        'job holds a guard that prints cleanup when dropped, then waits once. Each snippet builds the future and then prints end. Which snippets print cleanup?',
        ['let f = job(); drop(f);', 'let mut f = Box::pin(job()); let _ = f.as_mut().poll(&mut cx); drop(f);', 'let mut f = Box::pin(job()); while f.as_mut().poll(&mut cx).is_pending() {}', 'let mut f = Box::pin(job()); let _ = f.as_mut().poll(&mut cx); std::mem::forget(f);', 'let mut f = Box::pin(job()); let _ = f.as_mut().poll(&mut cx);'],
        [1, 2, 4],
        ['A future that was never polled has not created its locals.', 'forget skips the drop; a future that finishes or goes out of scope drops its locals.'],
        {
          checks: [
            { code: jobProg('let f = job();', 'drop(f);'), output: 'end' },
            { code: jobProg('let mut f = Box::pin(job());', 'let _ = f.as_mut().poll(&mut cx);', 'drop(f);'), output: 'cleanup\nend' },
            { code: jobProg('let mut f = Box::pin(job());', 'while f.as_mut().poll(&mut cx).is_pending() {}'), output: 'cleanup\nend' },
            { code: jobProg('let mut f = Box::pin(job());', 'let _ = f.as_mut().poll(&mut cx);', 'std::mem::forget(f);'), output: 'end' },
            { code: jobProg('let mut f = Box::pin(job());', 'let _ = f.as_mut().poll(&mut cx);'), output: 'end\ncleanup' },
          ],
        },
      ),
    ],
  },
];
