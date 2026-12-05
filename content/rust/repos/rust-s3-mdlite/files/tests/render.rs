use mdlite::{render, render_with_toc};

#[test]
fn renders_a_small_document() {
    let html = render("# Title\n\nSome *text* with a [link](http://x).\n\n- one\n- two\n");
    assert_eq!(
        html,
        "<h1 id=\"title\">Title</h1>\n<p>Some <em>text</em> with a <a href=\"http://x\">link</a>.</p>\n<ul>\n<li>one</li>\n<li>two</li>\n</ul>\n"
    );
}

#[test]
fn code_blocks_are_escaped_and_not_interpreted() {
    let html = render("```html\n<b>*x*</b> & more\n```\n");
    assert_eq!(html, "<pre><code class=\"language-html\">&lt;b&gt;*x*&lt;/b&gt; &amp; more</code></pre>\n");
}

#[test]
fn quotes_and_rules() {
    assert_eq!(render("> quoted\n"), "<blockquote>\n<p>quoted</p>\n</blockquote>\n");
    assert_eq!(render("---\n"), "<hr>\n");
}

#[test]
fn a_paragraph_ends_at_the_next_block() {
    let html = render("line one\nline two\n# Next\n");
    assert_eq!(html, "<p>line one\nline two</p>\n<h1 id=\"next\">Next</h1>\n");
}

#[test]
fn the_table_of_contents_links_to_the_heading_ids() {
    let html = render_with_toc("# Intro\n\n## Intro\n");
    assert_eq!(
        html,
        "<nav>\n<ul>\n<li class=\"level-1\"><a href=\"#intro\">Intro</a></li>\n<li class=\"level-2\"><a href=\"#intro-2\">Intro</a></li>\n</ul>\n</nav>\n<h1 id=\"intro\">Intro</h1>\n<h2 id=\"intro-2\">Intro</h2>\n"
    );
    assert_eq!(render_with_toc("just text\n"), "<p>just text</p>\n");
}
