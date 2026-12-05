# workers

A thread pool built on `std` alone, and a small program that uses it to checksum a list of lines on several threads.

```
cargo run -- run inputs.txt 3      # checksum every line of inputs.txt on 3 workers
cargo run -- count words.txt 2    # count the words of words.txt on 2 workers
cargo run -- handshake             # do two jobs need two workers at once?
cargo test
```

How it works: `ThreadPool::new(n)` starts `n` worker threads. They share the receiving end of one channel, `Arc<Mutex<Receiver>>`,
and each takes the next message when it is free. `execute` sends a job. Dropping the pool sends one `Stop` message per worker
behind the jobs already queued, then joins every worker, so every queued job has finished when `drop` returns.

Rules:

* Jobs run in parallel: while one worker is busy with a job, the other workers keep taking jobs from the channel.
* `run_jobs` returns the results in the order of the inputs, whatever order the workers finish in.
* The summary reports the count, the smallest and largest checksum, the mean, and the median. The median of an even number of
  values is the mean of the two middle values.
