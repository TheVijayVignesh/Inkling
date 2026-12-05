//! An amount of money in whole cents.

use std::fmt;
use std::str::FromStr;

use crate::error::ParseMoneyError;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Default)]
pub struct Money(i64);

impl Money {
    pub const ZERO: Money = Money(0);

    pub fn from_cents(cents: i64) -> Money {
        Money(cents)
    }

    pub fn cents(self) -> i64 {
        self.0
    }

    pub fn checked_add(self, other: Money) -> Option<Money> {
        self.0.checked_add(other.0).map(Money)
    }
}

/// Dollars with up to two decimals: `12`, `12.5` and `12.50` are all 1250 cents.
impl FromStr for Money {
    type Err = ParseMoneyError;

    fn from_str(text: &str) -> Result<Money, ParseMoneyError> {
        if text.is_empty() {
            return Err(ParseMoneyError::Empty);
        }
        if text.starts_with('-') {
            return Err(ParseMoneyError::Negative);
        }
        let (whole, frac) = text.split_once('.').unwrap_or((text, "0"));
        if frac.len() > 2 {
            return Err(ParseMoneyError::TooManyDecimals);
        }
        let whole: i64 = whole.parse().map_err(|_| ParseMoneyError::Digits)?;
        let frac: i64 = frac.parse().map_err(|_| ParseMoneyError::Digits)?;
        let cents = whole.checked_mul(100).and_then(|c| c.checked_add(frac));
        cents.map(Money).ok_or(ParseMoneyError::Digits)
    }
}

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let sign = if self.0 < 0 { "-" } else { "" };
        let cents = self.0.unsigned_abs();
        write!(f, "{sign}{}.{:02}", cents / 100, cents % 100)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_dollars_and_cents() {
        assert_eq!("12.34".parse(), Ok(Money(1234)));
        assert_eq!("7".parse(), Ok(Money(700)));
        assert_eq!("0.05".parse(), Ok(Money(5)));
    }

    #[test]
    fn rejects_bad_amounts() {
        assert_eq!("".parse::<Money>(), Err(ParseMoneyError::Empty));
        assert_eq!("-3".parse::<Money>(), Err(ParseMoneyError::Negative));
        assert_eq!("1.234".parse::<Money>(), Err(ParseMoneyError::TooManyDecimals));
        assert_eq!("abc".parse::<Money>(), Err(ParseMoneyError::Digits));
    }

    #[test]
    fn displays_with_two_decimals_and_a_sign() {
        assert_eq!(Money(1234).to_string(), "12.34");
        assert_eq!(Money(-3795).to_string(), "-37.95");
        assert_eq!(Money::ZERO.to_string(), "0.00");
    }
}
