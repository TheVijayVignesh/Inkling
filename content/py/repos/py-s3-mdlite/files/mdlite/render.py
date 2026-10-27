"""Turn blocks into HTML text. Each block kind has one renderer, found through a dict."""

import html

from mdlite.blocks import blocks
from mdlite.inline import render_inline
from mdlite.toc import anchor, render_toc

RENDERERS = {}


def renderer(kind):
    """Decorator: register the function as the renderer for blocks of this kind."""

    def register(func):
        RENDERERS[kind] = func
        return func

    return register


@renderer("heading")
def render_heading(block):
    title = block.lines[0]
    return f'<h{block.level} id="{anchor(title)}">{render_inline(title)}</h{block.level}>'


@renderer("paragraph")
def render_paragraph(block):
    return "<p>" + render_inline(" ".join(block.lines)) + "</p>"


@renderer("list")
def render_list(block):
    items = "".join(f"<li>{render_inline(line)}</li>" for line in block.lines)
    return f"<ul>{items}</ul>"


@renderer("olist")
def render_olist(block):
    items = "".join(f"<li>{render_inline(line)}</li>" for line in block.lines)
    return f"<ol>{items}</ol>"


@renderer("rule")
def render_rule(block):
    return "<hr>"


@renderer("quote")
def render_quote(block):
    return "<blockquote>" + render_inline(" ".join(block.lines)) + "</blockquote>"


@renderer("code")
def render_code(block):
    return "<pre><code>" + html.escape("\n".join(block.lines)) + "</code></pre>"


def render_document(text, title=None, with_toc=False):
    """Render the whole text; an optional <h1> title and table of contents come first."""
    parts = []
    if title:
        parts.append(f"<h1>{html.escape(title)}</h1>")
    if with_toc:
        parts.append(render_toc(text))
    parts.extend(RENDERERS[block.kind](block) for block in blocks(text))
    return "\n".join(parts)
