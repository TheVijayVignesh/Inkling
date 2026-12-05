//! The text inside a block: `code`, **strong**, *emphasis* and [links](url). Everything else is escaped text.

use crate::escape::{escape_attr, escape_html};

/// If `rest` starts with `open` and a later `close` encloses at least one character, the text between them and the bytes used.
fn delimited<'a>(rest: &'a str, open: &str, close: &str) -> Option<(&'a str, usize)> {
    let body = rest.strip_prefix(open)?;
    let end = body.find(close).filter(|&end| end > 0)?;
    Some((&body[..end], open.len() + end + close.len()))
}

/// `[label](url)` at the start of `rest`: the label, the url and the bytes used.
fn link(rest: &str) -> Option<(&str, &str, usize)> {
    let (label, used) = delimited(rest, "[", "]")?;
    let (url, used_url) = delimited(&rest[used..], "(", ")")?;
    Some((label, url, used + used_url))
}

pub fn render_inline(text: &str) -> String {
    let mut out = String::new();
    let mut plain_from = 0;
    let mut i = 0;
    while i < text.len() {
        let rest = &text[i..];
        let (html, used) = if let Some((code, used)) = delimited(rest, "`", "`") {
            (format!("<code>{}</code>", escape_html(code)), used)
        } else if let Some((inner, used)) = delimited(rest, "**", "**") {
            (format!("<strong>{}</strong>", render_inline(inner)), used)
        } else if let Some((inner, used)) = delimited(rest, "*", "*") {
            (format!("<em>{}</em>", render_inline(inner)), used)
        } else if let Some((label, url, used)) = link(rest) {
            (format!("<a href=\"{}\">{}</a>", escape_attr(url), render_inline(label)), used)
        } else {
            i += rest.chars().next().map_or(1, char::len_utf8);
            continue;
        };
        out.push_str(&escape_html(&text[plain_from..i]));
        out.push_str(&html);
        i += used;
        plain_from = i;
    }
    out.push_str(&escape_html(&text[plain_from..]));
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spans_and_links() {
        assert_eq!(render_inline("a *b* **c** `d`"), "a <em>b</em> <strong>c</strong> <code>d</code>");
        assert_eq!(render_inline("[x](http://y)"), "<a href=\"http://y\">x</a>");
    }

    #[test]
    fn unmatched_markers_stay_as_text() {
        assert_eq!(render_inline("2 * 3 = 6"), "2 * 3 = 6");
        assert_eq!(render_inline("a ** b"), "a ** b");
    }

    #[test]
    fn text_is_escaped_and_code_is_not_interpreted() {
        assert_eq!(render_inline("1 < 2"), "1 &lt; 2");
        assert_eq!(render_inline("`*x*`"), "<code>*x*</code>");
    }
}
