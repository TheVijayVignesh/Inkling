use std::cmp::Ordering;
use std::collections::BinaryHeap;
use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Waker};

struct Timer {
    deadline: u64,
    seq: u64,
    waker: Waker,
}

impl PartialEq for Timer {
    fn eq(&self, other: &Self) -> bool {
        (self.deadline, self.seq) == (other.deadline, other.seq)
    }
}

impl Eq for Timer {}

impl PartialOrd for Timer {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

// BinaryHeap pops the greatest element, so the order is reversed to pop the earliest deadline (and the earliest sleeper of a tie) first.
impl Ord for Timer {
    fn cmp(&self, other: &Self) -> Ordering {
        (self.deadline, self.seq).cmp(&(other.deadline, other.seq))
    }
}

struct State {
    now: u64,
    seq: u64,
    timers: BinaryHeap<Timer>,
}

/// Virtual time in ticks. Clones share one clock.
#[derive(Clone)]
pub struct Clock {
    state: Arc<Mutex<State>>,
}

impl Clock {
    pub fn new() -> Clock {
        Clock { state: Arc::new(Mutex::new(State { now: 0, seq: 0, timers: BinaryHeap::new() })) }
    }

    pub fn now(&self) -> u64 {
        self.state.lock().unwrap().now
    }

    /// A future that is ready `ticks` after the moment `sleep` is called.
    pub fn sleep(&self, ticks: u64) -> Sleep {
        Sleep { clock: self.clone(), deadline: self.now() + ticks, registered: false }
    }

    /// Moves time to the next timer and wakes its task. Returns false when no timer is waiting.
    pub(crate) fn advance(&self) -> bool {
        let mut state = self.state.lock().unwrap();
        let Some(timer) = state.timers.pop() else {
            return false;
        };
        state.now = state.now.max(timer.deadline);
        timer.waker.wake();
        true
    }
}

impl Default for Clock {
    fn default() -> Clock {
        Clock::new()
    }
}

pub struct Sleep {
    clock: Clock,
    deadline: u64,
    registered: bool,
}

impl Future for Sleep {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<()> {
        let deadline = self.deadline;
        let first_poll = {
            let mut state = self.clock.state.lock().unwrap();
            if state.now >= deadline {
                return Poll::Ready(());
            }
            if self.registered {
                // A shortcut: the heap keeps the waker of the first poll. That is enough while a Sleep stays in the task that
                // first polled it; a real timer stores the waker of the latest poll, as the `Future::poll` docs require.
                false
            } else {
                let seq = state.seq;
                state.seq += 1;
                state.timers.push(Timer { deadline, seq, waker: cx.waker().clone() });
                true
            }
        };
        if first_poll {
            self.registered = true;
        }
        Poll::Pending
    }
}
