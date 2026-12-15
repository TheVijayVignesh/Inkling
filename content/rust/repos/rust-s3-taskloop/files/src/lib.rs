//! taskloop: a single-threaded async executor on `std` alone.
//!
//! `exec::Executor` polls tasks from a ready queue; a `Waker` puts its task back on the queue. When nothing is ready the executor
//! asks `time::Clock` for the next timer and jumps virtual time to it, so the programs never really wait. `join::JoinHandle` is a
//! future for a spawned task's result and `chan` is an unbounded channel whose receiver is a future. `scenarios` holds the small
//! programs that the command line runs.

pub mod chan;
pub mod exec;
pub mod join;
pub mod scenarios;
pub mod time;
