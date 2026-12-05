//! ledger: an event-sourced ledger.
//!
//! script line --[commands::parse_command]--> Box<dyn Command> --[Ledger::execute]--> events --[Ledger::apply]--> new state
//! Only `apply` changes balances, and only by replaying events, so `Ledger::replay(ledger.events())` always equals the ledger.

pub mod commands;
pub mod error;
pub mod event;
pub mod ledger;
pub mod money;
pub mod report;

pub use ledger::Ledger;
pub use money::Money;
