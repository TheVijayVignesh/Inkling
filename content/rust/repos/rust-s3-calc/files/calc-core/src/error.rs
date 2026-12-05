//! One error type per stage, and the `CalcError` that carries any of them to the caller.

use std::error::Error;
use std::fmt;

#[derive(Debug, Clone, PartialEq)]
pub enum LexError {
    UnexpectedChar { ch: char, pos: usize },
    NumberTooLarge { pos: usize },
}

#[derive(Debug, Clone, PartialEq)]
pub enum ParseError {
    UnexpectedToken { found: String, pos: usize },
    UnclosedParen { pos: usize },
    UnexpectedEnd,
}

#[derive(Debug, Clone, PartialEq)]
pub enum EvalError {
    DivisionByZero,
    Overflow,
    NegativeExponent,
}

#[derive(Debug, Clone, PartialEq)]
pub enum CalcError {
    Lex(LexError),
    Parse(ParseError),
    Eval(EvalError),
}

impl CalcError {
    /// The byte offset in the source the error points at, when it has one.
    pub fn position(&self) -> Option<usize> {
        match self {
            CalcError::Lex(LexError::UnexpectedChar { pos, .. } | LexError::NumberTooLarge { pos }) => Some(*pos),
            CalcError::Parse(ParseError::UnexpectedToken { pos, .. } | ParseError::UnclosedParen { pos }) => Some(*pos),
            _ => None,
        }
    }
}

impl From<LexError> for CalcError {
    fn from(err: LexError) -> Self {
        CalcError::Lex(err)
    }
}

impl From<ParseError> for CalcError {
    fn from(err: ParseError) -> Self {
        CalcError::Parse(err)
    }
}

impl From<EvalError> for CalcError {
    fn from(err: EvalError) -> Self {
        CalcError::Eval(err)
    }
}

impl fmt::Display for CalcError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CalcError::Lex(LexError::UnexpectedChar { ch, .. }) => write!(f, "unexpected character '{ch}'"),
            CalcError::Lex(LexError::NumberTooLarge { .. }) => write!(f, "number does not fit in 64 bits"),
            CalcError::Parse(ParseError::UnexpectedToken { found, .. }) => write!(f, "unexpected {found}"),
            CalcError::Parse(ParseError::UnclosedParen { .. }) => write!(f, "unclosed parenthesis"),
            CalcError::Parse(ParseError::UnexpectedEnd) => write!(f, "expression ends too early"),
            CalcError::Eval(EvalError::DivisionByZero) => write!(f, "division by zero"),
            CalcError::Eval(EvalError::Overflow) => write!(f, "arithmetic overflow"),
            CalcError::Eval(EvalError::NegativeExponent) => write!(f, "negative exponent"),
        }
    }
}

impl Error for CalcError {}
