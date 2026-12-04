//! The command line, parsed into a value before anything runs.

use std::fmt;

pub const DEFAULT_WORKERS: usize = 3;

#[derive(Debug, PartialEq)]
pub enum Cli {
    /// Checksum every line of a file.
    Run { path: String, workers: usize },
    /// Count the words of a file, splitting its lines between the workers.
    Count { path: String, workers: usize },
    Handshake,
}

#[derive(Debug, PartialEq)]
pub enum CliError {
    Usage,
    BadWorkers(String),
}

impl fmt::Display for CliError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CliError::Usage => write!(f, "usage: workers run FILE [WORKERS] | workers count FILE [WORKERS] | workers handshake"),
            CliError::BadWorkers(text) => write!(f, "'{text}' is not a worker count (a whole number of at least 1)"),
        }
    }
}

fn workers(text: &str) -> Result<usize, CliError> {
    text.parse().ok().filter(|&n| n > 0).ok_or_else(|| CliError::BadWorkers(text.to_string()))
}

pub fn parse(args: &[String]) -> Result<Cli, CliError> {
    let words: Vec<&str> = args.iter().map(String::as_str).collect();
    match words[..] {
        ["run", path] => Ok(Cli::Run { path: path.to_string(), workers: DEFAULT_WORKERS }),
        ["run", path, n] => Ok(Cli::Run { path: path.to_string(), workers: workers(n)? }),
        ["count", path] => Ok(Cli::Count { path: path.to_string(), workers: DEFAULT_WORKERS }),
        ["count", path, n] => Ok(Cli::Count { path: path.to_string(), workers: workers(n)? }),
        ["handshake"] => Ok(Cli::Handshake),
        _ => Err(CliError::Usage),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> Vec<String> {
        list.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn parses_the_three_commands() {
        assert_eq!(parse(&args(&["run", "f.txt"])), Ok(Cli::Run { path: "f.txt".into(), workers: 3 }));
        assert_eq!(parse(&args(&["count", "f.txt", "5"])), Ok(Cli::Count { path: "f.txt".into(), workers: 5 }));
        assert_eq!(parse(&args(&["handshake"])), Ok(Cli::Handshake));
    }

    #[test]
    fn refuses_bad_input() {
        assert_eq!(parse(&args(&[])), Err(CliError::Usage));
        assert_eq!(parse(&args(&["run", "f", "0"])), Err(CliError::BadWorkers("0".into())));
        assert_eq!(parse(&args(&["run", "f", "many"])), Err(CliError::BadWorkers("many".into())));
    }
}
