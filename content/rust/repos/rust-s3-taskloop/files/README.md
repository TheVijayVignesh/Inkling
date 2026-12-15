# taskloop

A single-threaded async executor on `std` alone, with virtual time, and three small programs that run on it.

```
cargo run -- timers      # three tasks sleep for 30, 10 and 20 ticks
cargo run -- channel     # a producer sends three numbers, a consumer prints them
cargo run -- tree        # a parent task starts two children and adds their results
cargo test
```

How it works: `Spawner::spawn` boxes a future into a task and puts it on the ready queue. `Executor::run` polls the task at the front of the
queue; a task that is not finished keeps its future and waits for its `Waker`, which puts the task back on the queue. When the queue is empty
the executor asks the clock for the next timer, moves virtual time to that timer's deadline and wakes its task. The run ends when no task is
ready and no timer is waiting. Tasks that never finished are reported as stalled. A `JoinHandle` is a future for the task's result.

Rules:

* Timers fire in the order of their deadlines (a tie goes to the task that started sleeping first), and the clock never goes backwards.
* A task is polled only after it has been woken (or when it is new); nothing sleeps for real.
* A value that is sent is received at the virtual time at which it was sent.
* Dropping a `JoinHandle` does not cancel the task.
