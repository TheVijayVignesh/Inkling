//! kvconfig: parse a `key = value` configuration file with [sections], then print it or look one value up.
//!
//! usage: kvconfig [--get section.key] [FILE]   (reads standard input when FILE is missing)

use std::collections::BTreeMap;
use std::env;
use std::error::Error;
use std::fmt;
use std::fs;
use std::io::{self, Read};
use std::process::ExitCode;

/// Keys before the first `[section]` header live in this section.
const GLOBAL: &str = "global";

#[derive(Debug, PartialEq)]
enum ConfigError {
    UnclosedSection { line: usize },
    EmptyName { line: usize },
    NotKeyValue { line: usize, text: String },
    DuplicateKey { line: usize, section: String, key: String },
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ConfigError::UnclosedSection { line } => write!(f, "line {line}: section header is missing its ']'"),
            ConfigError::EmptyName { line } => write!(f, "line {line}: empty section or key name"),
            ConfigError::NotKeyValue { line, text } => write!(f, "line {line}: expected 'key = value', found '{text}'"),
            ConfigError::DuplicateKey { line, section, key } => write!(f, "line {line}: duplicate key '{key}' in [{section}]"),
        }
    }
}

impl Error for ConfigError {}

/// What one line of the file means.
#[derive(Debug, PartialEq)]
enum Line<'a> {
    Blank,
    Section(&'a str),
    Pair(&'a str, &'a str),
}

#[derive(Debug, Default)]
struct Config {
    sections: BTreeMap<String, BTreeMap<String, String>>,
}

impl Config {
    fn insert(&mut self, section: &str, key: &str, value: &str, line: usize) -> Result<(), ConfigError> {
        if self.sections.values().any(|entries| entries.contains_key(key)) {
            let (section, key) = (section.to_string(), key.to_string());
            return Err(ConfigError::DuplicateKey { line, section, key });
        }
        self.sections.entry(section.to_string()).or_default().insert(key.to_string(), value.to_string());
        Ok(())
    }

    fn get(&self, section: &str, key: &str) -> Option<&str> {
        self.sections.get(section)?.get(key).map(String::as_str)
    }
}

/// The part of a line that is not a comment: nothing for a comment line, and the text before an inline ` # `.
fn strip_comment(raw: &str) -> &str {
    if raw.trim_start().starts_with('#') {
        return "";
    }
    match raw.split_once('#') {
        Some((code, _)) => code,
        None => raw,
    }
}

fn classify(raw: &str, line: usize) -> Result<Line<'_>, ConfigError> {
    let text = strip_comment(raw).trim();
    if text.is_empty() {
        return Ok(Line::Blank);
    }
    if let Some(rest) = text.strip_prefix('[') {
        let name = rest.strip_suffix(']').ok_or(ConfigError::UnclosedSection { line })?.trim();
        if name.is_empty() {
            return Err(ConfigError::EmptyName { line });
        }
        return Ok(Line::Section(name));
    }
    let (key, value) = text
        .split_once('=')
        .ok_or_else(|| ConfigError::NotKeyValue { line, text: text.to_string() })?;
    let key = key.trim();
    if key.is_empty() {
        return Err(ConfigError::EmptyName { line });
    }
    Ok(Line::Pair(key, value.trim()))
}

fn parse(text: &str) -> Result<Config, ConfigError> {
    let mut config = Config::default();
    let mut section = GLOBAL.to_string();
    for (index, raw) in text.lines().enumerate() {
        let line = index + 1;
        match classify(raw, line)? {
            Line::Blank => {}
            Line::Section(name) => {
                section = name.to_string();
                config.sections.entry(section.clone()).or_default();
            }
            Line::Pair(key, value) => config.insert(&section, key, value, line)?,
        }
    }
    Ok(config)
}

fn render(config: &Config) -> String {
    let mut out = String::new();
    for (name, entries) in &config.sections {
        if !out.is_empty() {
            out.push('\n');
        }
        out.push_str(&format!("[{name}]\n"));
        for (key, value) in entries {
            out.push_str(&format!("{key} = {value}\n"));
        }
    }
    out
}

fn run(args: Vec<String>) -> Result<String, Box<dyn Error>> {
    let (mut get, mut path) = (None, None);
    let mut args = args.into_iter();
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--get" => get = Some(args.next().ok_or("--get needs a section.key")?),
            _ if path.is_none() => path = Some(arg),
            _ => return Err(format!("unexpected argument '{arg}'").into()),
        }
    }
    let text = match path {
        Some(path) => fs::read_to_string(path)?,
        None => {
            let mut text = String::new();
            io::stdin().read_to_string(&mut text)?;
            text
        }
    };
    let config = parse(&text)?;
    let Some(target) = get else {
        return Ok(render(&config));
    };
    let (section, key) = target.split_once('.').unwrap_or((GLOBAL, &target));
    match config.get(section, key) {
        Some(value) => Ok(format!("{value}\n")),
        None => Err(format!("no value for {target}").into()),
    }
}

fn main() -> ExitCode {
    match run(env::args().skip(1).collect()) {
        Ok(text) => {
            print!("{text}");
            ExitCode::SUCCESS
        }
        Err(err) => {
            eprintln!("kvconfig: {err}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn full_line_and_inline_comments_are_dropped() {
        let config = parse("# header\nname = demo # the name\n").unwrap();
        assert_eq!(config.get(GLOBAL, "name"), Some("demo"));
    }

    #[test]
    fn sections_group_keys() {
        let config = parse("[a]\nx = 1\n[b]\ny = 2\n").unwrap();
        assert_eq!(config.get("a", "x"), Some("1"));
        assert_eq!(config.get("a", "y"), None);
        assert_eq!(config.get("b", "y"), Some("2"));
    }

    #[test]
    fn value_keeps_later_equals_signs_and_may_be_empty() {
        let config = parse("a = b = c\nempty =\n").unwrap();
        assert_eq!(config.get(GLOBAL, "a"), Some("b = c"));
        assert_eq!(config.get(GLOBAL, "empty"), Some(""));
    }

    #[test]
    fn errors_name_the_line() {
        assert_eq!(parse("[a\n").unwrap_err(), ConfigError::UnclosedSection { line: 1 });
        assert_eq!(
            parse("\n\nnonsense\n").unwrap_err(),
            ConfigError::NotKeyValue { line: 3, text: "nonsense".into() }
        );
        let dup = parse("[a]\nx = 1\nx = 2\n").unwrap_err();
        assert_eq!(dup.to_string(), "line 3: duplicate key 'x' in [a]");
    }

    #[test]
    fn render_lists_sections_in_order() {
        let config = parse("[b]\ny = 2\n[a]\nx = 1\n").unwrap();
        assert_eq!(render(&config), "[a]\nx = 1\n\n[b]\ny = 2\n");
    }
}
