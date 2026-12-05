use ledger::commands::parse_command;
use ledger::error::{LedgerError, ParseError};
use ledger::{Ledger, Money};

fn run_all(lines: &[&str]) -> Ledger {
    let mut ledger = Ledger::new();
    for line in lines {
        ledger.execute(parse_command(line).unwrap().as_ref()).unwrap();
    }
    ledger
}

fn attempt(ledger: &mut Ledger, line: &str) -> Result<usize, LedgerError> {
    ledger.execute(parse_command(line).unwrap().as_ref())
}

#[test]
fn deposits_and_withdrawals_change_balances() {
    let mut ledger = run_all(&["open alice", "deposit alice 100", "withdraw alice 30.25"]);
    assert_eq!(ledger.balance("alice"), Ok(Money::from_cents(6975)));
    assert_eq!(attempt(&mut ledger, "withdraw alice 500"), Err(LedgerError::InsufficientFunds {
        account: "alice".into(),
        balance: Money::from_cents(6975),
        needed: Money::from_cents(50000),
    }));
}

#[test]
fn a_transfer_records_two_events_and_moves_the_money() {
    let ledger = run_all(&["open a", "open b", "deposit a 100", "deposit b 100", "transfer a b 30"]);
    assert_eq!(ledger.balance("a"), Ok(Money::from_cents(7000)));
    assert_eq!(ledger.balance("b"), Ok(Money::from_cents(13000)));
    assert_eq!(ledger.events().len(), 6);
}

#[test]
fn replaying_the_events_gives_the_same_state() {
    let ledger = run_all(&["open a", "open b", "deposit a 10", "deposit b 20", "transfer b a 5", "withdraw a 2"]);
    let rebuilt = Ledger::replay(ledger.events());
    assert_eq!(rebuilt.accounts().collect::<Vec<_>>(), ledger.accounts().collect::<Vec<_>>());
    assert_eq!(rebuilt.events(), ledger.events());
}

#[test]
fn refused_commands_change_nothing() {
    let mut ledger = run_all(&["open a"]);
    assert_eq!(attempt(&mut ledger, "open a"), Err(LedgerError::AlreadyOpen("a".into())));
    assert_eq!(attempt(&mut ledger, "deposit a 0"), Err(LedgerError::ZeroAmount));
    assert_eq!(attempt(&mut ledger, "deposit nobody 5"), Err(LedgerError::UnknownAccount("nobody".into())));
    assert_eq!(attempt(&mut ledger, "transfer a a 5"), Err(LedgerError::SameAccount));
    assert_eq!(ledger.events().len(), 1);
}

#[test]
fn bad_lines_are_parse_errors() {
    assert!(matches!(parse_command("fly alice"), Err(ParseError::UnknownCommand(_))));
    assert!(matches!(parse_command("deposit alice"), Err(ParseError::WrongArguments(_))));
    assert!(matches!(parse_command("deposit alice x"), Err(ParseError::BadAmount(_))));
    assert!(matches!(parse_command(""), Err(ParseError::Empty)));
}
