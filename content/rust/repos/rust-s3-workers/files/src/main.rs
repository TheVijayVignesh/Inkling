//! workers: checksum the lines of a file on a pool of threads, count its words, or test whether two jobs can run at once.
//!
//! usage: workers run FILE [WORKERS]
//!        workers count FILE [WORKERS]
//!        workers handshake

use std::env;
use std::fs;
use std::process::ExitCode;
use std::time::Duration;

use workers::cli::{self, Cli};
use workers::pipeline::{count_words, top};
use workers::runner::{handshake, run_jobs, Handshake};
use workers::stats::Summary;

fn read(path: &str) -> Result<String, String> {
    fs::read_to_string(path).map_err(|err| format!("{path}: {err}"))
}

fn run(command: Cli) -> Result<(), String> {
    match command {
        Cli::Run { path, workers } => {
            let text = read(&path)?;
            let inputs: Vec<String> = text.lines().map(str::to_string).filter(|line| !line.is_empty()).collect();
            let results = run_jobs(&inputs, workers);
            for result in &results {
                println!("job {} {:<8} checksum {}", result.id, result.input, result.checksum);
            }
            let sums: Vec<u32> = results.iter().map(|result| result.checksum).collect();
            match Summary::of(&sums) {
                Some(s) => println!("{} jobs on {workers} workers: min {}, max {}, mean {:.1}, median {:.1}", s.count, s.min, s.max, s.mean, s.median),
                None => println!("nothing to do"),
            }
        }
        Cli::Count { path, workers } => {
            let counts = count_words(&read(&path)?, workers);
            for (word, n) in top(&counts, 5) {
                println!("{n:>3} {word}");
            }
            println!("{} distinct words", counts.len());
        }
        Cli::Handshake => match handshake(Duration::from_millis(400)) {
            Handshake::Paired => println!("paired: the second job ran while the first was waiting"),
            Handshake::Unpaired => println!("unpaired: the second job never got a worker while the first was waiting"),
        },
    }
    Ok(())
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    let command = match cli::parse(&args) {
        Ok(command) => command,
        Err(err) => {
            eprintln!("workers: {err}");
            return ExitCode::from(2);
        }
    };
    match run(command) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("workers: {message}");
            ExitCode::FAILURE
        }
    }
}
