# ledger

An event-sourced ledger for bank accounts. A command is checked against the current state and, when it is allowed, produces events;
the state changes only by applying events. Replaying the whole event log from empty gives exactly the same state.

```
cargo run -- sample.txt
cargo test
```

Commands, one per line of a script (`#` starts a comment):

* `open NAME`: a new account with balance 0. Opening an existing account is an error.
* `deposit NAME AMOUNT`, `withdraw NAME AMOUNT`: AMOUNT is a positive number of dollars with at most two decimals (`12`, `12.5`,
  `12.50` are all twelve dollars fifty). A withdrawal may take the whole balance but never more.
* `transfer FROM TO AMOUNT`: moves money between two different accounts as one step: either both events are recorded or none.
  The sender must hold at least AMOUNT.

Layout: `money.rs` the amount type, `event.rs` the events, `commands/` one file per command (each decides what events to record),
`ledger.rs` the state and the log, `error.rs` the error types, `report.rs` runs a script and builds the printed report.
