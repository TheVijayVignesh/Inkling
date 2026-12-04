# mdlite

Renders a small subset of Markdown to HTML.

```
cargo run -- sample.md
cargo run -- --toc sample.md
cargo test
```

Blocks: headings (`#` to `######`, followed by a space), paragraphs, bullet lists (`-`, `*`, `+`), numbered lists (`1.`), fenced
code blocks (three backticks, optional language), block quotes (`>`) and horizontal rules (`---`).
Inline: `code`, `*emphasis*`, `**strong**` and `[text](url)` links.

Escaping: the characters `&`, `<` and `>` in text and in code are always written as `&amp;`, `&lt;` and `&gt;`, once. A line that
starts with hashes but has no space after them (`#hashtag`) is an ordinary paragraph, not a heading.

Layout: `block.rs` cuts the text into blocks that borrow slices of it, `inline.rs` renders the text inside a block, `escape.rs`
escapes text without copying it when nothing needs escaping, `toc.rs` makes unique heading ids and the table of contents (`--toc`), and `html.rs` writes the blocks out.
