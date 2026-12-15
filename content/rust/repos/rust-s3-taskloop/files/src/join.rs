use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Waker};

struct Slot<T> {
    value: Option<T>,
    waker: Option<Waker>,
}

/// A future for the result of a spawned task. Dropping it does not cancel the task.
pub struct JoinHandle<T> {
    slot: Arc<Mutex<Slot<T>>>,
}

/// The task's side of the slot: it stores the result and wakes whoever waits for it.
pub(crate) struct Completer<T> {
    slot: Arc<Mutex<Slot<T>>>,
}

pub(crate) fn pair<T>() -> (JoinHandle<T>, Completer<T>) {
    let slot = Arc::new(Mutex::new(Slot { value: None, waker: None }));
    (JoinHandle { slot: Arc::clone(&slot) }, Completer { slot })
}

impl<T> Completer<T> {
    pub(crate) fn complete(self, value: T) {
        let mut slot = self.slot.lock().unwrap();
        slot.value = Some(value);
        if let Some(waker) = slot.waker.take() {
            waker.wake();
        }
    }
}

impl<T> JoinHandle<T> {
    /// The result if the task has finished, without waiting.
    pub fn try_take(&self) -> Option<T> {
        self.slot.lock().unwrap().value.take()
    }
}

impl<T> Future for JoinHandle<T> {
    type Output = T;

    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<T> {
        let mut slot = self.slot.lock().unwrap();
        match slot.value.take() {
            Some(value) => Poll::Ready(value),
            None => {
                slot.waker = Some(cx.waker().clone());
                Poll::Pending
            }
        }
    }
}
