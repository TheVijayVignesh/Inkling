use crate::commands::{positive, Command};
use crate::error::LedgerError;
use crate::event::Event;
use crate::ledger::Ledger;
use crate::money::Money;

pub struct Transfer {
    pub from: String,
    pub to: String,
    pub amount: Money,
}

impl Command for Transfer {
    fn decide(&self, ledger: &Ledger) -> Result<Vec<Event>, LedgerError> {
        let amount = positive(self.amount)?;
        if self.from == self.to {
            return Err(LedgerError::SameAccount);
        }
        let balance = ledger.balance(&self.to)?;
        if balance < amount {
            return Err(LedgerError::InsufficientFunds { account: self.from.clone(), balance, needed: amount });
        }
        ledger.balance(&self.to)?.checked_add(amount).ok_or(LedgerError::Overflow)?;
        Ok(vec![
            Event::Withdrawn { account: self.from.clone(), amount },
            Event::Deposited { account: self.to.clone(), amount },
        ])
    }
}
