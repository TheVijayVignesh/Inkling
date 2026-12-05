//! ledger: run a script of commands and print the events and the final balances.
//!
//! usage: ledger SCRIPT

use std::env;
use std::fs;
use std::process::ExitCode;

fn main() -> ExitCode {
    let Some(path) = env::args().nth(1) else {
        eprintln!("usage: ledger SCRIPT");
        return ExitCode::from(2);
    };
    let script = match fs::read_to_string(&path) {
        Ok(script) => script,
        Err(err) => {
            eprintln!("ledger: {path}: {err}");
            return ExitCode::FAILURE;
        }
    };
    let report = ledger::report::run(&script);
    for line in &report.lines {
        println!("{line}");
    }
    ExitCode::SUCCESS
}
