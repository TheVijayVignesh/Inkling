use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::task::{Context, Wake, Waker};

use crate::join::{self, JoinHandle};
use crate::time::Clock;

type BoxFuture = Pin<Box<dyn Future<Output = ()> + Send + 'static>>;
type Ready = Arc<Mutex<VecDeque<Arc<Task>>>>;

struct Task {
    future: Mutex<Option<BoxFuture>>,
    ready: Ready,
}

impl Wake for Task {
    fn wake(self: Arc<Self>) {
        let ready = Arc::clone(&self.ready);
        ready.lock().unwrap().push_back(self);
    }
}

#[derive(Default)]
struct Counts {
    spawned: AtomicUsize,
    finished: AtomicUsize,
}

/// What a run came to: tasks that finished, and tasks that were still waiting when nothing could wake them any more.
#[derive(Debug, PartialEq, Eq)]
pub struct Report {
    pub finished: usize,
    pub stalled: usize,
}

/// Starts tasks. Clones are handed to tasks that spawn children.
#[derive(Clone)]
pub struct Spawner {
    ready: Ready,
    counts: Arc<Counts>,
}

impl Spawner {
    pub fn spawn<T: Send + 'static>(&self, future: impl Future<Output = T> + Send + 'static) -> JoinHandle<T> {
        let (handle, completer) = join::pair();
        let wrapped = async move {
            let output = future.await;
            completer.complete(output);
        };
        let task = Arc::new(Task { future: Mutex::new(Some(Box::pin(wrapped))), ready: Arc::clone(&self.ready) });
        self.counts.spawned.fetch_add(1, Ordering::SeqCst);
        self.ready.lock().unwrap().push_back(task);
        handle
    }
}

pub struct Executor {
    spawner: Spawner,
    clock: Clock,
}

impl Executor {
    pub fn new() -> Executor {
        let spawner = Spawner { ready: Arc::new(Mutex::new(VecDeque::new())), counts: Arc::new(Counts::default()) };
        Executor { spawner, clock: Clock::new() }
    }

    pub fn spawner(&self) -> Spawner {
        self.spawner.clone()
    }

    pub fn clock(&self) -> Clock {
        self.clock.clone()
    }

    /// Runs until no task is ready and no timer is waiting.
    pub fn run(&mut self) -> Report {
        loop {
            let next = self.spawner.ready.lock().unwrap().pop_front();
            match next {
                Some(task) => self.poll(task),
                None => {
                    if !self.clock.advance() {
                        break;
                    }
                }
            }
        }
        let spawned = self.spawner.counts.spawned.load(Ordering::SeqCst);
        let finished = self.spawner.counts.finished.load(Ordering::SeqCst);
        Report { finished, stalled: spawned - finished }
    }

    fn poll(&self, task: Arc<Task>) {
        let mut slot = task.future.lock().unwrap();
        // A finished task leaves its slot empty, so a wake that arrives after it finished finds nothing to poll.
        let Some(mut future) = slot.take() else {
            return;
        };
        let waker = Waker::from(Arc::clone(&task));
        let mut cx = Context::from_waker(&waker);
        if future.as_mut().poll(&mut cx).is_pending() {
            *slot = Some(future);
        } else {
            self.spawner.counts.finished.fetch_add(1, Ordering::SeqCst);
        }
    }
}

impl Default for Executor {
    fn default() -> Executor {
        Executor::new()
    }
}
