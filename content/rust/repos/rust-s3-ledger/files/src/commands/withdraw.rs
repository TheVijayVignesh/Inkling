use crate::commands::{positive, Command};
use crate::error::LedgerError;
use crate::event::Event;
use crate::ledger::Ledger;
use crate::money::Money;

pub struct Withdraw {
    pub account: String,
    pub amount: Money,
}

impl Command for Withdraw {
    fn decide(&self, ledger: &Ledger) -> Result<Vec<Event>, LedgerError> {
        let amount = positive(self.amount)?;
        let balance = ledger.balance(&self.account)?;
        if balance <= amount {
            return Err(LedgerError::InsufficientFunds { account: self.account.clone(), balance, needed: amount });
        }
        Ok(vec![Event::Withdrawn { account: self.account.clone(), amount }])
    }
}
