//! calc: evaluate one expression per line of a file or of standard input.
//!
//! usage: calc [--show] [FILE]

mod render;

use std::env;
use std::fs;
use std::io::{self, Read};
use std::process::ExitCode;

use calc_core::{eval::eval, parse, CalcError};

/// One line's result as text: `7`, or with `show` the tree written back, `1 + 2 * 3 = 7`.
fn answer(line: &str, show: bool) -> Result<String, CalcError> {
    let expr = parse(line)?;
    let value = eval(&expr)?;
    Ok(if show { format!("{expr} = {value}") } else { value.to_string() })
}

fn read_input(path: Option<&String>) -> io::Result<String> {
    match path {
        Some(path) => fs::read_to_string(path),
        None => {
            let mut text = String::new();
            io::stdin().read_to_string(&mut text)?;
            Ok(text)
        }
    }
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    let show = args.iter().any(|arg| arg == "--show");
    let text = match read_input(args.iter().find(|arg| !arg.starts_with("--"))) {
        Ok(text) => text,
        Err(err) => {
            eprintln!("calc: cannot read input: {err}");
            return ExitCode::FAILURE;
        }
    };
    let mut failed = false;
    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        match answer(line, show) {
            Ok(text) => println!("{text}"),
            Err(err) => {
                failed = true;
                eprint!("{}", render::error_text(line, &err));
            }
        }
    }
    if failed { ExitCode::FAILURE } else { ExitCode::SUCCESS }
}
