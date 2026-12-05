//! workers: a thread pool and a small job runner on top of it.
//!
//! `pool::ThreadPool` runs boxed closures (`job::Job`) on a fixed set of threads. `runner::run_jobs` sends one checksum job per
//! input, collects the results over a second channel and returns them in input order. `stats::Summary` describes the results. `pipeline::count_words` is a second use: split the lines, count in parallel, merge.

pub mod cli;
pub mod job;
pub mod pipeline;
pub mod pool;
pub mod runner;
pub mod stats;
