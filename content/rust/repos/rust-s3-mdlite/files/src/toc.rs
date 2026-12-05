//! Heading ids and the table of contents.

use std::collections::HashMap;

use crate::block::Block;
use crate::escape::{escape_attr, escape_html};

/// Turns heading text into an id: lower-case letters and digits, and one hyphen for every other run of characters.
pub fn slugify(text: &str) -> String {
    let mut slug = String::new();
    for c in text.chars() {
        if c.is_alphanumeric() {
            slug.extend(c.to_lowercase());
        } else if !slug.is_empty() && !slug.ends_with('-') {
            slug.push('-');
        }
    }
    slug.trim_end_matches('-').to_string()
}

/// Hands out unique ids: the second heading "Intro" gets "intro-2".
#[derive(Default)]
pub struct Slugger {
    seen: HashMap<String, usize>,
}

impl Slugger {
    pub fn id_for(&mut self, text: &str) -> String {
        let base = slugify(text);
        let count = self.seen.entry(base.clone()).or_insert(0);
        *count += 1;
        if *count == 1 { base } else { format!("{base}-{count}") }
    }
}

/// A `<nav>` with one link per heading, in document order, or nothing when there are no headings.
pub fn table_of_contents(blocks: &[Block<'_>]) -> String {
    let mut slugger = Slugger::default();
    let mut items = String::new();
    for block in blocks {
        if let Block::Heading { level, text } = block {
            let id = slugger.id_for(text);
            items.push_str(&format!("<li class=\"level-{level}\"><a href=\"#{}\">{}</a></li>\n", escape_attr(&id), escape_html(text)));
        }
    }
    if items.is_empty() { String::new() } else { format!("<nav>\n<ul>\n{items}</ul>\n</nav>\n") }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugs_are_lower_case_words_joined_by_hyphens() {
        assert_eq!(slugify("Release notes"), "release-notes");
        assert_eq!(slugify("  What's new?  "), "what-s-new");
    }

    #[test]
    fn repeated_headings_get_numbered_ids() {
        let mut slugger = Slugger::default();
        assert_eq!(slugger.id_for("Intro"), "intro");
        assert_eq!(slugger.id_for("Intro"), "intro-2");
        assert_eq!(slugger.id_for("intro"), "intro-3");
    }
}
