//! mdlite: render a Markdown file (or standard input) to HTML on standard output.
//!
//! usage: mdlite [--toc] [FILE]

use std::env;
use std::fs;
use std::io::{self, Read};
use std::process::ExitCode;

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
    let with_toc = args.iter().any(|arg| arg == "--toc");
    match read_input(args.iter().find(|arg| !arg.starts_with("--"))) {
        Ok(text) => {
            print!("{}", if with_toc { mdlite::render_with_toc(&text) } else { mdlite::render(&text) });
            ExitCode::SUCCESS
        }
        Err(err) => {
            eprintln!("mdlite: {err}");
            ExitCode::FAILURE
        }
    }
}
