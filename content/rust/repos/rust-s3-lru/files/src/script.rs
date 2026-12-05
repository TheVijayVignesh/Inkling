//! A tiny script language for trying the cache: `capacity N` first, then `put KEY VALUE`, `get KEY` and `show` lines.

use std::fmt;

use crate::cache::LruCache;

#[derive(Debug, PartialEq)]
pub enum ScriptError {
    NoCapacity,
    BadLine { line: usize, text: String },
}

impl fmt::Display for ScriptError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ScriptError::NoCapacity => write!(f, "the script must start with 'capacity N' (N at least 1)"),
            ScriptError::BadLine { line, text } => write!(f, "line {line}: cannot understand '{text}'"),
        }
    }
}

impl std::error::Error for ScriptError {}

/// Runs a script and returns what it prints, one line per command, then the statistics.
pub fn run(text: &str) -> Result<String, ScriptError> {
    let mut lines = text.lines().enumerate().map(|(i, l)| (i + 1, l.trim())).filter(|(_, l)| !l.is_empty() && !l.starts_with('#'));
    let capacity = match lines.next().map(|(_, l)| l.split_whitespace().collect::<Vec<_>>()) {
        Some(words) => match words[..] {
            ["capacity", n] => n.parse::<usize>().ok().filter(|&n| n > 0).ok_or(ScriptError::NoCapacity)?,
            _ => return Err(ScriptError::NoCapacity),
        },
        None => return Err(ScriptError::NoCapacity),
    };
    let mut cache: LruCache<String, String> = LruCache::new(capacity);
    let mut out = String::new();
    for (line, text) in lines {
        let words: Vec<&str> = text.split_whitespace().collect();
        match words[..] {
            ["put", key, value] => {
                let evicted = cache.put(key.to_string(), value.to_string());
                out.push_str(&format!("put {key}={value}"));
                if let Some((old_key, old_value)) = evicted {
                    out.push_str(&format!(" (evicted {old_key}={old_value})"));
                }
                out.push('\n');
            }
            ["get", key] => {
                let found = cache.get(&key.to_string()).map_or("miss".to_string(), |v| v.clone());
                out.push_str(&format!("get {key} -> {found}\n"));
            }
            ["show"] => {
                let keys: Vec<&str> = cache.keys().map(String::as_str).collect();
                out.push_str(&format!("show [{}] {}/{}\n", keys.join(", "), cache.len(), cache.capacity()));
            }
            _ => return Err(ScriptError::BadLine { line, text: text.to_string() }),
        }
    }
    out.push_str(&format!("stats {}\n", cache.stats()));
    Ok(out)
}
