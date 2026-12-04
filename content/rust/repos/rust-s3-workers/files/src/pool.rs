//! The thread pool: workers that take jobs from one shared channel, and a `Drop` that shuts them down gracefully.

use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

use crate::job::Job;

enum Message {
    Run(Job),
    Stop,
}

struct Worker {
    handle: Option<JoinHandle<()>>,
}

impl Worker {
    fn spawn(receiver: Arc<Mutex<Receiver<Message>>>) -> Worker {
        let handle = thread::spawn(move || {
            while let Ok(Message::Run(job)) = receiver.lock().unwrap().recv() {
                job();
            }
        });
        Worker { handle: Some(handle) }
    }
}

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<Sender<Message>>,
}

impl ThreadPool {
    /// Starts `size` worker threads. Panics when `size` is zero: a pool without workers would never run a job.
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0, "a pool needs at least one worker");
        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));
        let workers = (0..size).map(|_| Worker::spawn(Arc::clone(&receiver))).collect();
        ThreadPool { workers, sender: Some(sender) }
    }

    /// Queues a job. It runs on whichever worker is free first.
    pub fn execute<F: FnOnce() + Send + 'static>(&self, job: F) {
        let sender = self.sender.as_ref().expect("the pool is running until it is dropped");
        sender.send(Message::Run(Box::new(job))).expect("the workers are alive until the pool is dropped");
    }

    pub fn size(&self) -> usize {
        self.workers.len()
    }
}

impl Drop for ThreadPool {
    /// One `Stop` per worker goes in behind the queued jobs; then every worker is joined.
    fn drop(&mut self) {
        if let Some(sender) = self.sender.take() {
            for _ in &self.workers {
                sender.send(Message::Stop).expect("the workers are alive until they are joined");
            }
        }
        for worker in &mut self.workers {
            if let Some(handle) = worker.handle.take() {
                handle.join().expect("a worker thread does not panic");
            }
        }
    }
}
