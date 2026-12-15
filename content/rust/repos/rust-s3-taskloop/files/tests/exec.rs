use std::sync::{Arc, Mutex};

use taskloop::chan::channel;
use taskloop::exec::{Executor, Report};

#[test]
fn a_spawned_task_gives_its_result_to_the_join_handle() {
    let mut executor = Executor::new();
    let handle = executor.spawner().spawn(async { 6 * 7 });
    let report = executor.run();
    assert_eq!(report, Report { finished: 1, stalled: 0 });
    assert_eq!(handle.try_take(), Some(42));
}

#[test]
fn tasks_start_in_the_order_they_were_spawned() {
    let mut executor = Executor::new();
    let order = Arc::new(Mutex::new(Vec::new()));
    for n in 0..4 {
        let order = Arc::clone(&order);
        executor.spawner().spawn(async move { order.lock().unwrap().push(n) });
    }
    executor.run();
    assert_eq!(*order.lock().unwrap(), [0, 1, 2, 3]);
}

#[test]
fn a_single_sleep_ends_at_its_deadline() {
    let mut executor = Executor::new();
    let clock = executor.clock();
    let seen = clock.clone();
    let handle = executor.spawner().spawn(async move {
        clock.sleep(25).await;
        seen.now()
    });
    executor.run();
    assert_eq!(handle.try_take(), Some(25));
}

#[test]
fn values_already_queued_are_received_without_waiting() {
    let mut executor = Executor::new();
    let (tx, rx) = channel();
    tx.send(1);
    tx.send(2);
    drop(tx);
    let handle = executor.spawner().spawn(async move {
        let mut got = Vec::new();
        while let Some(n) = rx.recv().await {
            got.push(n);
        }
        got
    });
    executor.run();
    assert_eq!(handle.try_take(), Some(vec![1, 2]));
}

#[test]
fn dropping_the_last_sender_wakes_a_waiting_receiver() {
    let mut executor = Executor::new();
    let clock = executor.clock();
    let (tx, rx) = channel::<u32>();
    executor.spawner().spawn(async move {
        clock.sleep(5).await;
        drop(tx);
    });
    let handle = executor.spawner().spawn(async move { rx.recv().await });
    let report = executor.run();
    assert_eq!(report.stalled, 0);
    assert_eq!(handle.try_take(), Some(None));
}
