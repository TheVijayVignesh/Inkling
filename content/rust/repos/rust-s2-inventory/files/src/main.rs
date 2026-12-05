//! inventory: read stock records from a CSV file and print a report.
//!
//! usage: inventory FILE [--sort name|qty|value] [--low N]

use std::collections::BTreeMap;
use std::env;
use std::fmt;
use std::fs;
use std::process::ExitCode;

type Cents = u32;

#[derive(Debug, Clone, PartialEq)]
struct Item {
    sku: String,
    name: String,
    category: String,
    qty: u32,
    price: Cents,
}

/// Anything that has a quantity and a unit price can be valued.
trait Priced {
    fn qty(&self) -> u32;
    fn price(&self) -> Cents;

    fn value(&self) -> u64 {
        u64::from(self.qty() * self.price())
    }
}

impl Priced for Item {
    fn qty(&self) -> u32 {
        self.qty
    }

    fn price(&self) -> Cents {
        self.price
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum SortKey {
    Name,
    Qty,
    Value,
}

struct Options {
    path: String,
    sort: SortKey,
    low: u32,
}

#[derive(Debug, PartialEq)]
enum StockError {
    Usage(String),
    Io(String),
    FieldCount { line: usize, found: usize },
    BadNumber { line: usize, field: &'static str },
}

impl fmt::Display for StockError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            StockError::Usage(message) => write!(f, "{message}\nusage: inventory FILE [--sort name|qty|value] [--low N]"),
            StockError::Io(message) => write!(f, "{message}"),
            StockError::FieldCount { line, found } => write!(f, "line {line}: expected 5 fields, found {found}"),
            StockError::BadNumber { line, field } => write!(f, "line {line}: {field} is not a whole number"),
        }
    }
}

fn parse_options(args: &[String]) -> Result<Options, StockError> {
    let mut path = None;
    let mut sort = SortKey::Name;
    let mut low = 5;
    let mut args = args.iter();
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--sort" => {
                sort = match args.next().map(String::as_str) {
                    Some("name") => SortKey::Name,
                    Some("qty") => SortKey::Qty,
                    Some("value") => SortKey::Value,
                    _ => return Err(StockError::Usage("--sort needs name, qty or value".into())),
                }
            }
            "--low" => {
                let value = args.next().and_then(|v| v.parse().ok());
                low = value.ok_or_else(|| StockError::Usage("--low needs a number".into()))?;
            }
            other if !other.starts_with("--") && path.is_none() => path = Some(other.to_string()),
            other => return Err(StockError::Usage(format!("unexpected argument '{other}'"))),
        }
    }
    let path = path.ok_or_else(|| StockError::Usage("no file given".into()))?;
    Ok(Options { path, sort, low })
}

fn parse_line(text: &str, line: usize) -> Result<Item, StockError> {
    let fields: Vec<&str> = text.split(',').map(str::trim).collect();
    let [sku, name, category, qty, price] = fields[..] else {
        return Err(StockError::FieldCount { line, found: fields.len() });
    };
    Ok(Item {
        sku: sku.to_string(),
        name: name.to_string(),
        category: category.to_string(),
        qty: qty.parse().map_err(|_| StockError::BadNumber { line, field: "qty" })?,
        price: price.parse().map_err(|_| StockError::BadNumber { line, field: "price_cents" })?,
    })
}

/// Every line after the header; blank lines are skipped, and the first bad line stops the read.
fn parse_stock(text: &str) -> Result<Vec<Item>, StockError> {
    text.lines()
        .enumerate()
        .skip(1)
        .filter(|(_, text)| !text.trim().is_empty())
        .map(|(index, text)| parse_line(text, index + 1))
        .collect()
}

fn sort_items(items: &mut [Item], key: SortKey) {
    match key {
        SortKey::Name => items.sort_by(|a, b| a.name.cmp(&b.name)),
        SortKey::Qty => items.sort_by(|a, b| b.qty.cmp(&a.qty)),
        SortKey::Value => items.sort_by_key(|item| std::cmp::Reverse(item.value())),
    }
}

fn money(cents: u64) -> String {
    format!("{}.{:02}", cents / 100, cents % 100)
}

fn report(items: &[Item], low: u32) -> String {
    let mut by_category: BTreeMap<&str, Vec<&Item>> = BTreeMap::new();
    for item in items {
        by_category.entry(item.category.as_str()).or_default().push(item);
    }
    let mut out = String::new();
    for (category, members) in &by_category {
        out.push_str(&format!("== {category} ==\n"));
        for item in members {
            out.push_str(&format!("{:<6} {:<12} {:>5} x {:>8} = {:>10}\n", item.sku, item.name, item.qty, money(item.price.into()), money(item.value())));
        }
        let subtotal: u64 = members.iter().map(|item| item.value()).sum();
        out.push_str(&format!("{:>47}\n", format!("subtotal {}", money(subtotal))));
    }
    let total: u64 = items.iter().map(|item| item.value()).sum();
    out.push_str(&format!("Total: {} in {} items\n", money(total), items.len()));
    let running_low: Vec<String> = items.iter().filter(|item| item.qty < low).map(|item| format!("{} ({})", item.name, item.qty)).collect();
    if running_low.is_empty() {
        out.push_str("Low stock: none\n");
    } else {
        out.push_str(&format!("Low stock (under {low}): {}\n", running_low.join(", ")));
    }
    let best = items.iter().max_by_key(|item| item.value()).map(|item| format!("{} ({})", item.name, money(item.value())));
    out.push_str(&format!("Most valuable: {}\n", best.unwrap_or_else(|| "no items".to_string())));
    out
}

fn run(args: &[String]) -> Result<String, StockError> {
    let options = parse_options(args)?;
    let text = fs::read_to_string(&options.path).map_err(|err| StockError::Io(format!("{}: {err}", options.path)))?;
    let mut items = parse_stock(&text)?;
    sort_items(&mut items, options.sort);
    Ok(report(&items, options.low))
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    match run(&args) {
        Ok(text) => {
            print!("{text}");
            ExitCode::SUCCESS
        }
        Err(err) => {
            eprintln!("inventory: {err}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn item(name: &str, qty: u32, price: Cents) -> Item {
        Item { sku: "X-1".into(), name: name.into(), category: "misc".into(), qty, price }
    }

    #[test]
    fn parses_lines_and_reports_the_line_number() {
        let items = parse_stock("sku,name,category,qty,price_cents\nA-1,Anvil,tools,4,12000\n\nB-2,bolt,hardware,10,25\n").unwrap();
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].price, 12000);
        let err = parse_stock("header\nA-1,Anvil,tools,four,1\n").unwrap_err();
        assert_eq!(err, StockError::BadNumber { line: 2, field: "qty" });
        assert_eq!(parse_stock("header\na,b\n").unwrap_err(), StockError::FieldCount { line: 2, found: 2 });
    }

    #[test]
    fn value_is_quantity_times_price() {
        assert_eq!(item("a", 4, 250).value(), 1000);
    }

    #[test]
    fn sorts_by_quantity_and_by_value() {
        let mut items = vec![item("a", 1, 100), item("b", 5, 10), item("c", 3, 50)];
        sort_items(&mut items, SortKey::Qty);
        assert_eq!(items.iter().map(|i| i.name.as_str()).collect::<Vec<_>>(), ["b", "c", "a"]);
        sort_items(&mut items, SortKey::Value);
        assert_eq!(items.iter().map(|i| i.name.as_str()).collect::<Vec<_>>(), ["c", "a", "b"]);
    }

    #[test]
    fn options_accept_flags_in_any_order() {
        let args: Vec<String> = ["--low", "9", "stock.csv", "--sort", "qty"].iter().map(|s| s.to_string()).collect();
        let options = parse_options(&args).unwrap();
        assert_eq!((options.path.as_str(), options.sort, options.low), ("stock.csv", SortKey::Qty, 9));
    }

    #[test]
    fn money_has_two_decimals() {
        assert_eq!(money(480_00), "480.00");
        assert_eq!(money(5), "0.05");
    }
}
