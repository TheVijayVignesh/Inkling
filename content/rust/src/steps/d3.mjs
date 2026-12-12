// Deferred item D-3 · rust-async-deep: poll and Pending, a hand-written join (concurrency without threads), Pin, cancel safety.
// Facts follow the std docs (Future, Poll, Pin, pin!, Waker::noop), the Async Book and the error index (E0277, E0599). There is no runtime
// crate: every program drives its futures with a few lines of std (the same style as rust-async). Every program is compiled and run by the build.
import { L, guess, explain, watch, gotcha, recap, std, errorCode } from '../lib.mjs';

export const sources = {
  'rust-async-deep': [std('std/future/trait.Future.html', 'Future'), std('std/pin/index.html', 'std::pin'), { title: 'The Async Book: Pinning', url: 'https://rust-lang.github.io/async-book/part-reference/pinning.html' }, errorCode('E0277', 'trait bound not satisfied')],
};

const USE = 'use std::{future::Future, pin::{pin, Pin}, task::{Context, Poll, Waker}};';
const USEP = 'use std::{future::Future, pin::Pin, task::{Context, Poll, Waker}};';
// A future that is Pending once and Ready the second time it is polled (a "yield point").
const YIELD = ['struct Yield(bool);', 'impl Future for Yield { type Output = (); fn poll(mut self: Pin<&mut Self>, _: &mut Context<\'_>) -> Poll<()> { if self.0 { Poll::Ready(()) } else { self.0 = true; Poll::Pending } } }'];

export const asyncDeepSnippet = L(
  USE,
  'struct Yield(bool);',
  'impl Future for Yield {',
  '    type Output = ();',
  '    fn poll(mut self: Pin<&mut Self>, _: &mut Context<\'_>) -> Poll<()> {',
  '        if self.0 { Poll::Ready(()) } else { self.0 = true; Poll::Pending }',
  '    }',
  '}',
  'async fn task(name: &str, n: u32) { for i in 1..=n { println!("{name}{i}"); Yield(false).await; } }',
  'fn join2(a: impl Future<Output = ()>, b: impl Future<Output = ()>) {',
  '    let (mut a, mut b) = (pin!(a), pin!(b));',
  '    let (mut cx, mut done) = (Context::from_waker(Waker::noop()), [false; 2]);',
  '    while !(done[0] && done[1]) {',
  '        if !done[0] { done[0] = a.as_mut().poll(&mut cx).is_ready(); }',
  '        if !done[1] { done[1] = b.as_mut().poll(&mut cx).is_ready(); }',
  '    }',
  '}',
  'fn main() { join2(task("a", 2), task("b", 3)); }',
);
export const adNotUnpin = L('fn is_unpin<T: Unpin>(_: &T) {}', 'async fn one() -> u32 { 1 }', 'fn main() {', '    is_unpin(&5);', '    is_unpin(&one());', '}');
export const adYield = YIELD;
export const adUse = USE;
export const adUseP = USEP;

export default {
  'rust-async-deep': [
    guess(
      'A guess first. Two async tasks are awaited one after the other inside one future, and each task stops once between its two lines. In what order are the lines printed?',
      L(USE, ...YIELD, 'async fn say(s: &str) { println!("{s}1"); Yield(false).await; println!("{s}2"); }', 'fn main() {', '    let mut f = pin!(async { say("x").await; say("y").await; });', '    let mut cx = Context::from_waker(Waker::noop());', '    while f.as_mut().poll(&mut cx).is_pending() {}', '}'),
      ['x1 y1 x2 y2', 'x1 x2 y1 y2', 'y1 y2 x1 x2', 'It depends on the scheduler'],
      1,
      '`.await` means "run this to the end before going on". Awaiting `say("x")` and then `say("y")` in one future is sequential: the second task does not start until the first has finished, even though the first one stops once in the middle. Doing two things at once needs the two futures to be polled side by side, which is what a join does.',
      'x1\nx2\ny1\ny2',
    ),
    explain(
      'poll, Pending and Ready',
      'A future is a state machine with one method, `poll`. Each call runs the code until it either finishes (`Poll::Ready(value)`) or has to wait (`Poll::Pending`), and a later `poll` continues from where it stopped. `.await` inside an async function is a loop that polls the inner future and returns `Pending` up the chain when it is pending. The `Yield` future here is the smallest one that can wait: Pending the first time and Ready the second. A finished future must not be polled again; async code panics if you do.',
      L(USE, ...YIELD, 'fn main() {', '    let mut cx = Context::from_waker(Waker::noop());', '    let mut y = pin!(Yield(false));', '    println!("{:?}", y.as_mut().poll(&mut cx));', '    println!("{:?}", y.as_mut().poll(&mut cx));', '}'),
      'Pending\nReady(())',
    ),
    explain(
      'A hand-written join: concurrency without threads',
      '`join2` polls two futures in turn until both are `Ready`, remembering which one is done so that it never polls a finished one. When `a` is Pending, `b` gets to run, and the other way round, on a single thread: that is concurrency (progress on several things by interleaving), as opposed to parallelism (several things at the same instant on several cores). It only works because each task gives control back at its `.await`; a task that computes for a long time without awaiting blocks all the others. `futures::join!` is this loop driven by a real waker instead of a busy loop, and executors such as tokio add a queue of the tasks that were woken.',
      asyncDeepSnippet,
      'a1\nb1\na2\nb2\nb3',
    ),
    explain(
      'Pin: why poll takes a pinned reference',
      'An async function may hold a reference to its own local across an `.await` (`let r = &s; ...await; r.len()`), so the future contains a pointer into itself. Moving such a future in memory would leave the pointer dangling. `Pin<&mut F>` is the promise that the future will not be moved again, and `poll` takes `self: Pin<&mut Self>`. `pin!(f)` pins a future on the stack, `Box::pin(f)` on the heap; `as_mut()` re-borrows the pin for the next `poll`. Types that are safe to move anyway, such as numbers, are `Unpin` and can ignore all this.',
      L(USEP, ...YIELD, 'async fn keep() -> usize { let s = String::from("hello"); let r = &s; Yield(false).await; r.len() }', 'fn main() {', '    let mut f = Box::pin(keep());', '    let mut cx = Context::from_waker(Waker::noop());', '    println!("{:?}", f.as_mut().poll(&mut cx));', '    println!("{:?}", f.as_mut().poll(&mut cx));', '}'),
      'Pending\nReady(5)',
    ),
    explain(
      'Cancellation: dropping a future at an await',
      'A future that is dropped before it finishes is cancelled: the code after the `.await` it stopped at never runs, and the locals alive at that point are dropped in the normal way. This is how a timeout or `select!` abandons the loser. A future is cancel safe when being dropped at any await leaves nothing lost or half done; a future that has already read some bytes into its own buffer and then awaits more is not (the bytes it read vanish with it). A future that was never polled has not started, so dropping it runs none of its body.',
      L(USEP, ...YIELD, 'struct Guard;', 'impl Drop for Guard { fn drop(&mut self) { println!("cleanup"); } }', 'async fn job() { let _g = Guard; println!("start"); Yield(false).await; println!("finished"); }', 'fn main() {', '    let mut f = Box::pin(job());', '    let _ = f.as_mut().poll(&mut Context::from_waker(Waker::noop()));', '    drop(f);', '    println!("cancelled");', '}'),
      'start\ncleanup\ncancelled',
    ),
    watch(
      'Follow the snippet. `task("a", 2)` prints a1 and yields, then a2; `task("b", 3)` prints b1, b2 and b3. `join2` polls a, then b, in rounds: round one prints a1 and b1, round two prints a2 and b2, and in round three a finishes and b prints b3. When `done[0]` is set, a is no longer polled. The output alternates for as long as both have something to do, and no thread is involved.',
      'a1\nb1\na2\nb2\nb3',
    ),
    gotcha(
      'Most futures from an async block or function are not `Unpin`, because they may hold references into themselves. A function that needs an `Unpin` type, such as `Pin::new(&mut f)` or a combinator that polls through `&mut f`, is E0277, "cannot be unpinned", and the note suggests `pin!` or `Box::pin`. Pin the future first; do not try to make it `Unpin`.',
      adNotUnpin,
      undefined,
      { code: 'E0277', line: 5 },
    ),
    recap(
      'A future is a state machine: poll returns Ready(value) or Pending, and a later poll resumes; a finished future must not be polled again.',
      'Sequential .await runs one future to the end before the next; a join polls several futures in turn: concurrency on one thread, which needs every task to yield at its awaits.',
      'poll takes Pin<&mut Self> because a future can point into itself; pin! pins on the stack, Box::pin on the heap, async futures are not Unpin (E0277 where Unpin is required).',
      'Dropping a future at an await cancels it: later code never runs and locals are dropped; be careful with state that lives only inside the future.',
    ),
  ],
};
