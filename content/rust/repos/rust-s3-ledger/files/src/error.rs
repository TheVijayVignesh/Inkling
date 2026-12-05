//! The error types: one per layer, joined with `From` so that `?` converts them on the way up.

use std::error::Error;
use std::fmt;

use crate::money::Money;

#[derive(Debug, Clone, PartialEq)]
pub enum ParseMoneyError {
    Empty,
    Digits,
    TooManyDecimals,
    Negative,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ParseError {
    Empty,
    UnknownCommand(String),
    WrongArguments(String),
    BadAmount(ParseMoneyError),
}

#[derive(Debug, Clone, PartialEq)]
pub enum LedgerError {
    UnknownAccount(String),
    AlreadyOpen(String),
    InsufficientFunds { account: String, balance: Money, needed: Money },
    ZeroAmount,
    SameAccount,
    Overflow,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ScriptError {
    Parse(ParseError),
    Ledger(LedgerError),
}

impl From<ParseMoneyError> for ParseError {
    fn from(err: ParseMoneyError) -> Self {
        ParseError::BadAmount(err)
    }
}

impl From<ParseError> for ScriptError {
    fn from(err: ParseError) -> Self {
        ScriptError::Parse(err)
    }
}

impl From<LedgerError> for ScriptError {
    fn from(err: LedgerError) -> Self {
        ScriptError::Ledger(err)
    }
}

impl fmt::Display for ParseMoneyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ParseMoneyError::Empty => write!(f, "no amount"),
            ParseMoneyError::Digits => write!(f, "an amount is digits with an optional decimal part"),
            ParseMoneyError::TooManyDecimals => write!(f, "at most two decimals"),
            ParseMoneyError::Negative => write!(f, "an amount cannot be negative"),
        }
    }
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ParseError::Empty => write!(f, "empty command"),
            ParseError::UnknownCommand(name) => write!(f, "unknown command '{name}'"),
            ParseError::WrongArguments(name) => write!(f, "wrong arguments for '{name}'"),
            ParseError::BadAmount(err) => write!(f, "bad amount: {err}"),
        }
    }
}

impl fmt::Display for LedgerError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LedgerError::UnknownAccount(name) => write!(f, "no account named {name}"),
            LedgerError::AlreadyOpen(name) => write!(f, "account {name} is already open"),
            LedgerError::InsufficientFunds { account, balance, needed } => {
                write!(f, "insufficient funds in {account}: has {balance}, needs {needed}")
            }
            LedgerError::ZeroAmount => write!(f, "the amount must be more than zero"),
            LedgerError::SameAccount => write!(f, "cannot transfer to the same account"),
            LedgerError::Overflow => write!(f, "the balance would overflow"),
        }
    }
}

impl fmt::Display for ScriptError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ScriptError::Parse(err) => write!(f, "{err}"),
            ScriptError::Ledger(err) => write!(f, "{err}"),
        }
    }
}

impl Error for ParseMoneyError {}
impl Error for ParseError {}
impl Error for LedgerError {}

impl Error for ScriptError {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            ScriptError::Parse(err) => Some(err),
            ScriptError::Ledger(err) => Some(err),
        }
    }
}
