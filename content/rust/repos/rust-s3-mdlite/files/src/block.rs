//! Cuts Markdown text into blocks. A block borrows slices of the text, so nothing is copied here.

#[derive(Debug, PartialEq)]
pub enum Block<'a> {
    Heading { level: u8, text: &'a str },
    Paragraph(Vec<&'a str>),
    List { ordered: bool, items: Vec<&'a str> },
    Code { lang: Option<&'a str>, lines: Vec<&'a str> },
    Quote(Vec<&'a str>),
    Rule,
}

/// `# Title` gives (1, "Title"): one to six hashes, then text.
fn parse_heading(line: &str) -> Option<(u8, &str)> {
    let rest = line.trim_start_matches('#');
    let level = line.len() - rest.len();
    if level == 0 || level > 6 {
        return None;
    }
    Some((level as u8, rest.trim()))
}

fn is_rule(line: &str) -> bool {
    let compact: String = line.chars().filter(|c| !c.is_whitespace()).collect();
    compact.len() >= 3 && ['-', '*', '_'].iter().any(|&mark| compact.chars().all(|c| c == mark))
}

/// A list line: whether the list is numbered, and the text after the marker.
fn list_item(line: &str) -> Option<(bool, &str)> {
    if let Some(text) = ["- ", "* ", "+ "].iter().find_map(|marker| line.strip_prefix(marker)) {
        return Some((false, text.trim()));
    }
    let (number, text) = line.split_once(". ")?;
    (!number.is_empty() && number.chars().all(|c| c.is_ascii_digit())).then_some((true, text.trim()))
}

fn quote_text(line: &str) -> Option<&str> {
    line.strip_prefix('>').map(|text| text.strip_prefix(' ').unwrap_or(text))
}

/// Does this line begin something other than a paragraph?
fn starts_block(line: &str) -> bool {
    line.starts_with("```") || is_rule(line) || parse_heading(line).is_some() || quote_text(line).is_some() || list_item(line).is_some()
}

pub fn parse_blocks(src: &str) -> Vec<Block<'_>> {
    let mut blocks = Vec::new();
    let mut lines = src.lines().peekable();
    while let Some(line) = lines.next() {
        if line.trim().is_empty() {
            continue;
        }
        if let Some(info) = line.strip_prefix("```") {
            let lang = Some(info.trim()).filter(|lang| !lang.is_empty());
            let body: Vec<&str> = lines.by_ref().take_while(|l| !l.starts_with("```")).collect();
            blocks.push(Block::Code { lang, lines: body });
        } else if is_rule(line) {
            blocks.push(Block::Rule);
        } else if let Some((level, text)) = parse_heading(line) {
            blocks.push(Block::Heading { level, text });
        } else if let Some(first) = quote_text(line) {
            let mut quoted = vec![first];
            while let Some(more) = lines.next_if(|l| quote_text(l).is_some()).and_then(quote_text) {
                quoted.push(more);
            }
            blocks.push(Block::Quote(quoted));
        } else if let Some((ordered, first)) = list_item(line) {
            let mut items = vec![first];
            while let Some((_, more)) = lines.next_if(|l| list_item(l).is_some_and(|(o, _)| o == ordered)).and_then(list_item) {
                items.push(more);
            }
            blocks.push(Block::List { ordered, items });
        } else {
            let mut paragraph = vec![line.trim()];
            while let Some(more) = lines.next_if(|l| !l.trim().is_empty() && !starts_block(l)) {
                paragraph.push(more.trim());
            }
            blocks.push(Block::Paragraph(paragraph));
        }
    }
    blocks
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn headings_have_one_to_six_hashes() {
        assert_eq!(parse_blocks("# One"), [Block::Heading { level: 1, text: "One" }]);
        assert_eq!(parse_blocks("###### Six"), [Block::Heading { level: 6, text: "Six" }]);
        assert_eq!(parse_blocks("####### Seven"), [Block::Paragraph(vec!["####### Seven"])]);
    }

    #[test]
    fn consecutive_lines_group_into_one_block() {
        let blocks = parse_blocks("a\nb\n\n- x\n- y\n1. z\n\n> q\n> r\n---\n");
        assert_eq!(
            blocks,
            [
                Block::Paragraph(vec!["a", "b"]),
                Block::List { ordered: false, items: vec!["x", "y"] },
                Block::List { ordered: true, items: vec!["z"] },
                Block::Quote(vec!["q", "r"]),
                Block::Rule,
            ]
        );
    }

    #[test]
    fn fenced_code_keeps_its_lines_and_language() {
        let blocks = parse_blocks("```rust\nlet x = 1;\n\nlet y = 2;\n```\nafter");
        assert_eq!(blocks[0], Block::Code { lang: Some("rust"), lines: vec!["let x = 1;", "", "let y = 2;"] });
        assert_eq!(blocks[1], Block::Paragraph(vec!["after"]));
    }
}
