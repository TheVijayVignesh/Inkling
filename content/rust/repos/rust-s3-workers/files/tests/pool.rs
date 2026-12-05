use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::Duration;

use workers::job::checksum;
use workers::pool::ThreadPool;
use workers::runner::run_jobs;
use workers::stats::Summary;

#[test]
fn dropping_the_pool_waits_for_queued_jobs() {
    let done = Arc::new(AtomicUsize::new(0));
    let pool = ThreadPool::new(3);
    for _ in 0..20 {
        let done = Arc::clone(&done);
        pool.execute(move || {
            std::thread::sleep(Duration::from_millis(2));
            done.fetch_add(1, Ordering::SeqCst);
        });
    }
    drop(pool);
    assert_eq!(done.load(Ordering::SeqCst), 20);
}

#[test]
#[should_panic(expected = "at least one worker")]
fn an_empty_pool_is_refused() {
    let _ = ThreadPool::new(0);
}

#[test]
fn results_come_back_in_input_order() {
    let inputs: Vec<String> = ["x", "yy", "zzz", "w"].iter().map(|s| s.to_string()).collect();
    let results = run_jobs(&inputs, 4);
    assert_eq!(results.iter().map(|r| r.id).collect::<Vec<_>>(), [0, 1, 2, 3]);
    assert_eq!(results[1].checksum, checksum("yy"));
}

#[test]
fn the_summary_of_three_results() {
    let inputs: Vec<String> = ["a", "b", "c"].iter().map(|s| s.to_string()).collect();
    let sums: Vec<u32> = run_jobs(&inputs, 2).iter().map(|r| r.checksum).collect();
    let summary = Summary::of(&sums).unwrap();
    assert_eq!(summary.count, 3);
    assert_eq!(summary.median, f64::from(checksum("b")));
}
