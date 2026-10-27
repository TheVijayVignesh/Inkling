"""A table of contents built lazily from the heading blocks."""

import re

from mdlite.blocks import blocks


def anchor(title):
    """'Next steps!' -> 'next-steps'."""
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def headings(text):
    """Yield (level, title, anchor) for every heading, without building the whole page."""
    for block in blocks(text):
        if block.kind == "heading":
            title = block.lines[0]
            yield block.level, title, anchor(title)


def render_toc(text):
    items = [f'{"  " * (level - 1)}- <a href="#{slug}">{title}</a>' for level, title, slug in headings(text)]
    return "\n".join(items)
