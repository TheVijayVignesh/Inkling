//! Runs a script against a fresh ledger and builds the text the command line prints.

use crate::commands::parse_command;
use crate::error::ScriptError;
use crate::ledger::Ledger;

pub struct Report {
    pub ledger: Ledger,
    pub lines: Vec<String>,
    pub failures: usize,
}

/// Parses and executes one line; returns how many events it recorded.
fn step(ledger: &mut Ledger, line: &str) -> Result<usize, ScriptError> {
    let command = parse_command(line)?;
    Ok(ledger.execute(command.as_ref())?)
}

pub fn run(script: &str) -> Report {
    let mut ledger = Ledger::new();
    let mut lines = Vec::new();
    let mut failures = 0;
    for (index, raw) in script.lines().enumerate() {
        let line = raw.split('#').next().unwrap_or("").trim();
        if line.is_empty() {
            continue;
        }
        let before = ledger.events().len();
        match step(&mut ledger, line) {
            Ok(_) => lines.extend(ledger.events()[before..].iter().map(|event| format!("+ {event}"))),
            Err(err) => {
                failures += 1;
                lines.push(format!("line {}: error: {err}", index + 1));
            }
        }
    }
    lines.push("balances:".to_string());
    lines.extend(ledger.accounts().map(|(name, money)| format!("  {name} {money}")));
    Report { ledger, lines, failures }
}
