//! The state (balances) and the log (events). `execute` is the only way in; `apply` is private.

use std::collections::BTreeMap;

use crate::commands::Command;
use crate::error::LedgerError;
use crate::event::Event;
use crate::money::Money;

#[derive(Debug, Default)]
pub struct Ledger {
    balances: BTreeMap<String, Money>,
    log: Vec<Event>,
}

impl Ledger {
    pub fn new() -> Ledger {
        Ledger::default()
    }

    pub fn exists(&self, account: &str) -> bool {
        self.balances.contains_key(account)
    }

    pub fn balance(&self, account: &str) -> Result<Money, LedgerError> {
        self.balances.get(account).copied().ok_or_else(|| LedgerError::UnknownAccount(account.to_string()))
    }

    pub fn events(&self) -> &[Event] {
        &self.log
    }

    /// The accounts with their balances, in name order.
    pub fn accounts(&self) -> impl Iterator<Item = (&str, Money)> {
        self.balances.iter().map(|(name, &money)| (name.as_str(), money))
    }

    /// Asks the command what to record, applies those events and logs them. Nothing changes when the command refuses.
    pub fn execute(&mut self, command: &dyn Command) -> Result<usize, LedgerError> {
        let events = command.decide(self)?;
        for event in &events {
            self.apply(event);
        }
        let count = events.len();
        self.log.extend(events);
        Ok(count)
    }

    fn apply(&mut self, event: &Event) {
        match event {
            Event::Opened { account } => {
                self.balances.insert(account.clone(), Money::ZERO);
            }
            Event::Deposited { account, amount } => {
                let balance = self.balances.entry(account.clone()).or_default();
                *balance = Money::from_cents(balance.cents() + amount.cents());
            }
            Event::Withdrawn { account, amount } => {
                let balance = self.balances.entry(account.clone()).or_default();
                *balance = Money::from_cents(balance.cents() - amount.cents());
            }
        }
    }

    /// Rebuilds a ledger from its events alone.
    pub fn replay(events: &[Event]) -> Ledger {
        let mut ledger = Ledger::new();
        for event in events {
            ledger.apply(event);
        }
        ledger.log = events.to_vec();
        ledger
    }
}
