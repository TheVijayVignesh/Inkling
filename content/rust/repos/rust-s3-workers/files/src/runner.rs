//! Puts work on a pool and collects what comes back.

use std::sync::mpsc;
use std::time::Duration;

use crate::job::checksum;
use crate::pool::ThreadPool;

#[derive(Debug, Clone, PartialEq)]
pub struct JobResult {
    pub id: usize,
    pub input: String,
    pub checksum: u32,
}

/// Checksums every input on a pool of `workers` threads. The results come back in the order of the inputs.
pub fn run_jobs(inputs: &[String], workers: usize) -> Vec<JobResult> {
    let pool = ThreadPool::new(workers);
    let (sender, receiver) = mpsc::channel();
    for (id, input) in inputs.iter().cloned().enumerate() {
        let sender = sender.clone();
        pool.execute(move || {
            let checksum = checksum(&input);
            sender.send(JobResult { id, input, checksum }).expect("the collector waits for every result");
        });
    }
    drop(sender);
    drop(pool);
    let mut results: Vec<JobResult> = receiver.iter().collect();
    results.sort_by_key(|result| result.id);
    results
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Handshake {
    /// The second job ran while the first was still waiting for it.
    Paired,
    /// The first job gave up waiting: the second never got a worker in time.
    Unpaired,
}

/// Starts two jobs on a pool of two workers. The first waits up to `wait` for a signal that only the second sends.
pub fn handshake(wait: Duration) -> Handshake {
    let pool = ThreadPool::new(2);
    let (signal, signalled) = mpsc::channel::<()>();
    let (outcome, outcomes) = mpsc::channel();
    pool.execute(move || {
        outcome.send(signalled.recv_timeout(wait).is_ok()).expect("the caller waits for the outcome");
    });
    pool.execute(move || {
        let _ = signal.send(());
    });
    drop(pool);
    if outcomes.recv().expect("the first job reports once") { Handshake::Paired } else { Handshake::Unpaired }
}
