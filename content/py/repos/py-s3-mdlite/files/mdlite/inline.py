"""Inline markup: code spans, bold, italic and links. HTML in the text is escaped first."""

import html
import re

CODE = re.compile(r"`([^`]+)`")
BOLD = re.compile(r"\*\*(.+?)\*\*")
ITALIC = re.compile(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)")
LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
PLACEHOLDER = re.compile(r"\x00(\d+)\x00")


def render_inline(text):
    """Return HTML for one run of text. Code spans are set aside so no other rule touches them."""
    saved = []

    def stash(match):
        saved.append(f"<code>{match.group(1)}</code>")
        return f"\x00{len(saved) - 1}\x00"

    result = html.escape(text, quote=False)
    result = CODE.sub(stash, result)
    result = BOLD.sub(r"<strong>\1</strong>", result)
    result = ITALIC.sub(r"<em>\1</em>", result)
    result = LINK.sub(lambda m: f'<a href="{m.group(2)}">{m.group(1)}</a>', result)
    return PLACEHOLDER.sub(lambda m: saved[int(m.group(1))], result)
