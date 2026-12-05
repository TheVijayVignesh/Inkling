//! The facts the ledger records. State is derived from them and from nothing else.

use std::fmt;

use crate::money::Money;

#[derive(Debug, Clone, PartialEq)]
pub enum Event {
    Opened { account: String },
    Deposited { account: String, amount: Money },
    Withdrawn { account: String, amount: Money },
}

impl fmt::Display for Event {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Event::Opened { account } => write!(f, "opened {account}"),
            Event::Deposited { account, amount } => write!(f, "deposited {amount} to {account}"),
            Event::Withdrawn { account, amount } => write!(f, "withdrew {amount} from {account}"),
        }
    }
}
