//! Commands decide; the ledger records. Each command is a small struct that implements `Command`, held as a trait object.

mod deposit;
mod open;
mod transfer;
mod withdraw;

use crate::error::{LedgerError, ParseError};
use crate::event::Event;
use crate::ledger::Ledger;
use crate::money::Money;

pub use deposit::Deposit;
pub use open::Open;
pub use transfer::Transfer;
pub use withdraw::Withdraw;

pub trait Command {
    /// The events to record if this command is allowed now. Reads the ledger and never changes it.
    fn decide(&self, ledger: &Ledger) -> Result<Vec<Event>, LedgerError>;
}

/// Amounts of zero are never worth an event.
pub(crate) fn positive(amount: Money) -> Result<Money, LedgerError> {
    if amount == Money::ZERO { Err(LedgerError::ZeroAmount) } else { Ok(amount) }
}

pub fn parse_command(line: &str) -> Result<Box<dyn Command>, ParseError> {
    let words: Vec<&str> = line.split_whitespace().collect();
    match words[..] {
        ["open", account] => Ok(Box::new(Open { account: account.to_string() })),
        ["deposit", account, amount] => Ok(Box::new(Deposit { account: account.to_string(), amount: amount.parse()? })),
        ["withdraw", account, amount] => Ok(Box::new(Withdraw { account: account.to_string(), amount: amount.parse()? })),
        ["transfer", from, to, amount] => {
            Ok(Box::new(Transfer { from: from.to_string(), to: to.to_string(), amount: amount.parse()? }))
        }
        ["open" | "deposit" | "withdraw" | "transfer", ..] => Err(ParseError::WrongArguments(words[0].to_string())),
        [name, ..] => Err(ParseError::UnknownCommand(name.to_string())),
        [] => Err(ParseError::Empty),
    }
}
