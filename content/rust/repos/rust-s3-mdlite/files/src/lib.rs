//! mdlite: a small Markdown to HTML renderer.
//!
//! text --[block::parse_blocks]--> blocks that borrow the text --[html::render_blocks]--> HTML
//! (the text inside a block goes through `inline::render_inline`, which escapes with `escape::escape_html`; `toc` makes heading ids)

pub mod block;
pub mod escape;
pub mod html;
pub mod inline;
pub mod toc;

/// Renders Markdown text to an HTML fragment.
pub fn render(markdown: &str) -> String {
    html::render_blocks(&block::parse_blocks(markdown))
}

/// Like `render`, with a table of contents in front when the document has headings.
pub fn render_with_toc(markdown: &str) -> String {
    let blocks = block::parse_blocks(markdown);
    format!("{}{}", toc::table_of_contents(&blocks), html::render_blocks(&blocks))
}
