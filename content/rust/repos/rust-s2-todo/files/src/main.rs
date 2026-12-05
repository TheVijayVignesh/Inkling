//! todo: a small task list kept in `todo.txt`.
//!
//! usage: todo list [--all] | add WORDS... | done ID | rm ID

use std::fmt;
use std::fs;
use std::io::ErrorKind;
use std::process::ExitCode;

const FILE: &str = "todo.txt";
const USAGE: &str = "usage: todo list [--all] | add WORDS... | done ID | rm ID";

#[derive(Debug, Clone, PartialEq)]
struct Item {
    id: u32,
    text: String,
    done: bool,
}

impl fmt::Display for Item {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let mark = if self.done { 'x' } else { ' ' };
        write!(f, "[{mark}] {:>2}  {}", self.id, self.text)
    }
}

#[derive(Debug, PartialEq)]
enum Command {
    List { all: bool },
    Add(String),
    Done(u32),
    Remove(u32),
}

#[derive(Debug, PartialEq)]
enum TodoError {
    Usage,
    NoSuchItem(u32),
    BadFile { line: usize },
    Io(String),
}

impl fmt::Display for TodoError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TodoError::Usage => write!(f, "{USAGE}"),
            TodoError::NoSuchItem(id) => write!(f, "no item with id {id}"),
            TodoError::BadFile { line } => write!(f, "{FILE}: cannot read line {line}"),
            TodoError::Io(message) => write!(f, "{message}"),
        }
    }
}

fn parse_id(text: &str) -> Result<u32, TodoError> {
    text.parse().map_err(|_| TodoError::Usage)
}

fn parse_command(args: &[String]) -> Result<Command, TodoError> {
    match args {
        [cmd] if cmd == "list" => Ok(Command::List { all: false }),
        [cmd, flag] if cmd == "list" && flag == "--all" => Ok(Command::List { all: true }),
        [cmd, words @ ..] if cmd == "add" && !words.is_empty() => Ok(Command::Add(words.concat())),
        [cmd, id] if cmd == "done" => Ok(Command::Done(parse_id(id)?)),
        [cmd, id] if cmd == "rm" => Ok(Command::Remove(parse_id(id)?)),
        _ => Err(TodoError::Usage),
    }
}

#[derive(Debug, Default)]
struct Store {
    items: Vec<Item>,
}

impl Store {
    fn parse(text: &str) -> Result<Store, TodoError> {
        let mut items = Vec::new();
        for (index, line) in text.lines().enumerate().filter(|(_, line)| !line.trim().is_empty()) {
            let bad = || TodoError::BadFile { line: index + 1 };
            let mut parts = line.splitn(3, '|');
            let (Some(id), Some(state), Some(text)) = (parts.next(), parts.next(), parts.next()) else {
                return Err(bad());
            };
            let done = match state.trim() {
                "open" => false,
                "done" => true,
                _ => return Err(bad()),
            };
            items.push(Item { id: id.trim().parse().map_err(|_| bad())?, text: text.trim().to_string(), done });
        }
        Ok(Store { items })
    }

    fn to_text(&self) -> String {
        let mut out = String::new();
        for item in &self.items {
            let state = if item.done { "done" } else { "open" };
            out.push_str(&format!("{}|{}|{}\n", item.id, state, item.text));
        }
        out
    }

    fn add(&mut self, text: String) -> u32 {
        let id = self.items.len() as u32 + 1;
        self.items.push(Item { id, text, done: false });
        id
    }

    fn find_mut(&mut self, id: u32) -> Result<&mut Item, TodoError> {
        self.items.iter_mut().find(|item| item.id == id).ok_or(TodoError::NoSuchItem(id))
    }

    fn remove(&mut self, id: u32) -> Result<Item, TodoError> {
        let position = self.items.iter().position(|item| item.id == id).ok_or(TodoError::NoSuchItem(id))?;
        Ok(self.items.remove(position))
    }
}

fn execute(command: Command, store: &mut Store) -> Result<String, TodoError> {
    Ok(match command {
        Command::List { all } => {
            let shown: Vec<String> = store.items.iter().filter(|item| all || !item.done).map(Item::to_string).collect();
            if shown.is_empty() { "nothing to do\n".to_string() } else { format!("{}\n", shown.join("\n")) }
        }
        Command::Add(text) => {
            let id = store.add(text.clone());
            format!("added {id}: {text}\n")
        }
        Command::Done(id) => {
            let item = store.find_mut(id)?;
            item.done = true;
            format!("done: {item}\n")
        }
        Command::Remove(id) => format!("removed: {}\n", store.remove(id)?),
    })
}

fn run(args: &[String]) -> Result<String, TodoError> {
    let command = parse_command(args)?;
    let text = match fs::read_to_string(FILE) {
        Ok(text) => text,
        Err(err) if err.kind() == ErrorKind::NotFound => String::new(),
        Err(err) => return Err(TodoError::Io(err.to_string())),
    };
    let mut store = Store::parse(&text)?;
    let changes = !matches!(command, Command::List { .. });
    let output = execute(command, &mut store)?;
    if changes {
        fs::write(FILE, store.to_text()).map_err(|err| TodoError::Io(err.to_string()))?;
    }
    Ok(output)
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match run(&args) {
        Ok(output) => {
            print!("{output}");
            ExitCode::SUCCESS
        }
        Err(err) => {
            eprintln!("todo: {err}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn words(list: &[&str]) -> Vec<String> {
        list.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn parses_commands() {
        assert_eq!(parse_command(&words(&["list"])), Ok(Command::List { all: false }));
        assert_eq!(parse_command(&words(&["list", "--all"])), Ok(Command::List { all: true }));
        assert_eq!(parse_command(&words(&["add", "milk"])), Ok(Command::Add("milk".into())));
        assert_eq!(parse_command(&words(&["done", "2"])), Ok(Command::Done(2)));
        assert_eq!(parse_command(&words(&["rm", "x"])), Err(TodoError::Usage));
        assert_eq!(parse_command(&words(&["add"])), Err(TodoError::Usage));
        assert_eq!(parse_command(&[]), Err(TodoError::Usage));
    }

    #[test]
    fn file_round_trip() {
        let text = "1|done|Order flour\n2|open|Bake | bread\n";
        let store = Store::parse(text).unwrap();
        assert_eq!(store.items[1].text, "Bake | bread");
        assert_eq!(store.to_text(), "1|done|Order flour\n2|open|Bake | bread\n");
        assert_eq!(Store::parse("1|maybe|x\n").unwrap_err(), TodoError::BadFile { line: 1 });
    }

    #[test]
    fn new_items_follow_the_list() {
        let mut store = Store::parse("1|open|a\n2|open|b\n").unwrap();
        assert_eq!(store.add("c".into()), 3);
        assert_eq!(store.items.len(), 3);
    }

    #[test]
    fn done_and_remove_find_items_by_id() {
        let mut store = Store::parse("1|open|a\n2|open|b\n").unwrap();
        assert_eq!(execute(Command::Done(2), &mut store).unwrap(), "done: [x]  2  b\n");
        assert_eq!(execute(Command::Remove(1), &mut store).unwrap(), "removed: [ ]  1  a\n");
        assert_eq!(store.remove(9), Err(TodoError::NoSuchItem(9)));
    }

    #[test]
    fn list_hides_done_items_unless_asked() {
        let mut store = Store::parse("1|done|a\n2|open|b\n").unwrap();
        assert_eq!(execute(Command::List { all: false }, &mut store).unwrap(), "[ ]  2  b\n");
        assert!(execute(Command::List { all: true }, &mut store).unwrap().starts_with("[x]  1  a\n"));
    }
}
