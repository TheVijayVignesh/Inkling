//! wordfreq: count how often each word occurs in the text on standard input.
//!
//! usage: wordfreq [--top N] [--min N] < text.txt

use std::collections::BTreeMap;
use std::env;
use std::fmt;
use std::io::{self, Read};
use std::process::ExitCode;

const DEFAULT_TOP: usize = 10;

/// What the command line asked for.
#[derive(Debug, PartialEq)]
struct Options {
    top: usize,
    min: usize,
}

impl Default for Options {
    fn default() -> Self {
        Options { top: DEFAULT_TOP, min: 0 }
    }
}

#[derive(Debug, PartialEq)]
enum ArgError {
    MissingValue(String),
    BadNumber { flag: String, value: String },
    Unknown(String),
}

impl fmt::Display for ArgError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ArgError::MissingValue(flag) => write!(f, "{flag} needs a value"),
            ArgError::BadNumber { flag, value } => write!(f, "{flag}: '{value}' is not a number"),
            ArgError::Unknown(arg) => write!(f, "unknown argument '{arg}'"),
        }
    }
}

/// How many times each distinct word occurred, and how many words there were in all.
#[derive(Debug, Default)]
struct Tally {
    counts: BTreeMap<String, usize>,
    total: usize,
}

fn parse_args(mut args: impl Iterator<Item = String>) -> Result<Options, ArgError> {
    let mut opts = Options::default();
    while let Some(arg) = args.next() {
        let slot = match arg.as_str() {
            "--top" => &mut opts.top,
            "--min" => &mut opts.min,
            _ => return Err(ArgError::Unknown(arg)),
        };
        let value = args.next().ok_or_else(|| ArgError::MissingValue(arg.clone()))?;
        *slot = value.parse().map_err(|_| ArgError::BadNumber { flag: arg, value })?;
    }
    Ok(opts)
}

/// The key a token is counted under: no punctuation at either end, no capital letters.
fn normalize(token: &str) -> String {
    token
        .trim_matches(|c: char| !c.is_alphanumeric())
        .to_ascii_lowercase()
}

fn count_words(text: &str) -> Tally {
    let mut tally = Tally::default();
    for token in text.split_whitespace() {
        let word = normalize(token);
        if word.is_empty() {
            continue;
        }
        *tally.counts.entry(word).or_insert(0) += 1;
        tally.total += 1;
    }
    tally
}

/// The rows to show: most frequent first, ties in alphabetical order, none that occur fewer than `min` times, at most `top` rows.
fn select<'a>(tally: &'a Tally, opts: &Options) -> Vec<(&'a str, usize)> {
    let mut ranked: Vec<(&str, usize)> = tally.counts.iter().map(|(w, &n)| (w.as_str(), n)).collect();
    ranked.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    ranked.into_iter().filter(|&(_, n)| n > opts.min).take(opts.top).collect()
}

fn render(rows: &[(&str, usize)], tally: &Tally) -> String {
    let width = rows.iter().map(|(_, n)| n.to_string().len()).max().unwrap_or(1);
    let mut out = String::new();
    for (word, n) in rows {
        out.push_str(&format!("{n:>width$}  {word}\n"));
    }
    out.push_str(&format!("{} words, {} distinct\n", tally.total, tally.counts.len()));
    out
}

fn main() -> ExitCode {
    let opts = match parse_args(env::args().skip(1)) {
        Ok(opts) => opts,
        Err(err) => {
            eprintln!("wordfreq: {err}");
            eprintln!("usage: wordfreq [--top N] [--min N] < text.txt");
            return ExitCode::from(2);
        }
    };
    let mut text = String::new();
    if let Err(err) = io::stdin().read_to_string(&mut text) {
        eprintln!("wordfreq: cannot read input: {err}");
        return ExitCode::FAILURE;
    }
    let tally = count_words(&text);
    let rows = select(&tally, &opts);
    print!("{}", render(&rows, &tally));
    ExitCode::SUCCESS
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> impl Iterator<Item = String> {
        list.iter().map(|s| s.to_string()).collect::<Vec<_>>().into_iter()
    }

    #[test]
    fn normalize_trims_punctuation_and_folds_ascii_case() {
        assert_eq!(normalize("\"Don't,"), "don't");
        assert_eq!(normalize("NOON!"), "noon");
        assert_eq!(normalize("--"), "");
    }

    #[test]
    fn counts_repeated_words() {
        let tally = count_words("a b a. A, c");
        assert_eq!(tally.total, 5);
        assert_eq!(tally.counts["a"], 3);
        assert_eq!(tally.counts.len(), 3);
    }

    #[test]
    fn ties_are_ordered_alphabetically() {
        let tally = count_words("pear apple pear apple fig");
        let rows = select(&tally, &Options::default());
        assert_eq!(rows, vec![("apple", 2), ("pear", 2), ("fig", 1)]);
    }

    #[test]
    fn top_limits_the_rows() {
        let tally = count_words("a a a b b c");
        let rows = select(&tally, &Options { top: 2, min: 1 });
        assert_eq!(rows, vec![("a", 3), ("b", 2)]);
    }

    #[test]
    fn parses_flags() {
        assert_eq!(parse_args(args(&[])), Ok(Options::default()));
        assert_eq!(parse_args(args(&["--top", "3", "--min", "2"])), Ok(Options { top: 3, min: 2 }));
        assert_eq!(parse_args(args(&["--top"])), Err(ArgError::MissingValue("--top".into())));
        assert!(matches!(parse_args(args(&["--min", "x"])), Err(ArgError::BadNumber { .. })));
        assert_eq!(parse_args(args(&["-v"])), Err(ArgError::Unknown("-v".into())));
    }
}
