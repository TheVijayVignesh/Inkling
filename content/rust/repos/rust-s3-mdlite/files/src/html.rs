//! Writes blocks out as HTML, one block per line or group of lines.

use std::fmt::Write;

use crate::block::Block;
use crate::escape::{escape_attr, escape_html};
use crate::inline::render_inline;
use crate::toc::Slugger;

pub fn render_blocks(blocks: &[Block<'_>]) -> String {
    let mut out = String::new();
    let mut slugger = Slugger::default();
    for block in blocks {
        match block {
            Block::Heading { level, text } => writeln!(out, "<h{level} id=\"{}\">{}</h{level}>", slugger.id_for(text), render_inline(text)),
            Block::Paragraph(lines) => writeln!(out, "<p>{}</p>", render_inline(&lines.join("\n"))),
            Block::List { ordered, items } => {
                let tag = if *ordered { "ol" } else { "ul" };
                let items: String = items.iter().map(|item| format!("<li>{}</li>\n", render_inline(item))).collect();
                writeln!(out, "<{tag}>\n{items}</{tag}>")
            }
            Block::Code { lang, lines } => {
                let class = lang.map(|lang| format!(" class=\"language-{}\"", escape_attr(lang))).unwrap_or_default();
                writeln!(out, "<pre><code{class}>{}</code></pre>", escape_html(&lines.join("\n")))
            }
            Block::Quote(lines) => writeln!(out, "<blockquote>\n<p>{}</p>\n</blockquote>", render_inline(&lines.join("\n"))),
            Block::Rule => writeln!(out, "<hr>"),
        }
        .expect("writing to a String cannot fail");
    }
    out
}
