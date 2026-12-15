use std::sync::{Arc, Mutex};

use crate::chan;
use crate::exec::{Executor, Report, Spawner};
use crate::time::Clock;

/// Timestamped lines, shared between tasks.
#[derive(Clone)]
pub struct Log {
    clock: Clock,
    lines: Arc<Mutex<Vec<String>>>,
}

impl Log {
    fn new(clock: Clock) -> Log {
        Log { clock, lines: Arc::new(Mutex::new(Vec::new())) }
    }

    fn say(&self, text: impl AsRef<str>) {
        let now = self.clock.now();
        self.lines.lock().unwrap().push(format!("[t={now:>2}] {}", text.as_ref()));
    }
}

pub struct Outcome {
    pub lines: Vec<String>,
    pub report: Report,
}

fn finish(mut executor: Executor, log: Log) -> Outcome {
    let report = executor.run();
    let lines = log.lines.lock().unwrap().clone();
    Outcome { lines, report }
}

/// Three tasks sleep for different times; each says when it woke.
pub fn timers() -> Outcome {
    let executor = Executor::new();
    let log = Log::new(executor.clock());
    for (name, ticks) in [("slow", 30), ("quick", 10), ("middle", 20)] {
        let (clock, log) = (executor.clock(), log.clone());
        executor.spawner().spawn(async move {
            clock.sleep(ticks).await;
            log.say(format!("{name} woke after {ticks}"));
        });
    }
    finish(executor, log)
}

/// A producer sends three numbers, ten ticks apart; a consumer prints each as it arrives.
pub fn channel() -> Outcome {
    let executor = Executor::new();
    let clock = executor.clock();
    let log = Log::new(clock.clone());
    let (tx, rx) = chan::channel::<u32>();
    let (producer_log, producer_clock) = (log.clone(), clock.clone());
    executor.spawner().spawn(async move {
        for n in 1..=3 {
            producer_clock.sleep(10).await;
            producer_log.say(format!("sent {n}"));
            tx.send(n);
        }
    });
    let consumer_log = log.clone();
    executor.spawner().spawn(async move {
        while let Some(n) = rx.recv().await {
            consumer_log.say(format!("got {n}"));
        }
        consumer_log.say("closed");
    });
    finish(executor, log)
}

/// A parent task starts two children, waits for both and adds their results.
pub fn tree() -> Outcome {
    let executor = Executor::new();
    let log = Log::new(executor.clock());
    executor.spawner().spawn(parent(executor.spawner(), executor.clock(), log.clone()));
    finish(executor, log)
}

async fn parent(spawner: Spawner, clock: Clock, log: Log) {
    log.say("parent starts");
    let a = spawner.spawn(child("a", 20, clock.clone(), log.clone()));
    let b = spawner.spawn(child("b", 10, clock.clone(), log.clone()));
    let total = a.await + b.await;
    log.say(format!("parent got {total}"));
}

async fn child(name: &'static str, ticks: u64, clock: Clock, log: Log) -> u64 {
    log.say(format!("child {name} starts"));
    clock.sleep(ticks).await;
    log.say(format!("child {name} done"));
    ticks * 2
}
