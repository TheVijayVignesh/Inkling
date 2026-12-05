use crate::commands::{positive, Command};
use crate::error::LedgerError;
use crate::event::Event;
use crate::ledger::Ledger;
use crate::money::Money;

pub struct Deposit {
    pub account: String,
    pub amount: Money,
}

impl Command for Deposit {
    fn decide(&self, ledger: &Ledger) -> Result<Vec<Event>, LedgerError> {
        let amount = positive(self.amount)?;
        ledger.balance(&self.account)?.checked_add(amount).ok_or(LedgerError::Overflow)?;
        Ok(vec![Event::Deposited { account: self.account.clone(), amount }])
    }
}
