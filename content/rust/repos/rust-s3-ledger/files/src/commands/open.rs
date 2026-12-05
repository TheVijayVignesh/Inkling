use crate::commands::Command;
use crate::error::LedgerError;
use crate::event::Event;
use crate::ledger::Ledger;

pub struct Open {
    pub account: String,
}

impl Command for Open {
    fn decide(&self, ledger: &Ledger) -> Result<Vec<Event>, LedgerError> {
        if ledger.exists(&self.account) {
            return Err(LedgerError::AlreadyOpen(self.account.clone()));
        }
        Ok(vec![Event::Opened { account: self.account.clone() }])
    }
}
