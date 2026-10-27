"""Split Markdown-style text into blocks with a small line-by-line state machine."""

import re
from dataclasses import dataclass, field

HEADING = re.compile(r"(#{1,6})\s+(.*?)\s*#*\s*$")
LIST_ITEM = re.compile(r"[-*]\s+(.*)")
QUOTE = re.compile(r">\s?(.*)")
ORDERED = re.compile(r"\d+[.)]\s+(.*)")
RULE = re.compile(r"(-{3,}|\*{3,})")


@dataclass
class Block:
    kind: str  # "heading", "paragraph", "list", "olist", "quote", "code" or "rule"
    lines: list = field(default_factory=list)
    level: int = 0


def classify(line):
    """Return (kind, text without its marker) for a line of a paragraph, list, numbered list or quote."""
    if match := LIST_ITEM.fullmatch(line):
        return "list", match.group(1)
    if match := ORDERED.fullmatch(line):
        return "olist", match.group(1)
    if match := QUOTE.fullmatch(line):
        return "quote", match.group(1)
    return "paragraph", line.strip()


def blocks(text):
    """Yield the Block objects of `text` one at a time."""
    kind = None
    pending = []
    in_code = False
    for line in text.splitlines():
        if in_code:
            if line.startswith("```"):
                yield Block("code", pending)
                kind, pending, in_code = None, [], False
            else:
                pending.append(line)
            continue
        if line.startswith("```"):
            if kind:
                yield Block(kind, pending)
            kind, pending, in_code = "code", [], True
            continue
        if not line.strip():
            if kind:
                yield Block(kind, pending)
            kind, pending = None, []
            continue
        if RULE.fullmatch(line.strip()):
            if kind:
                yield Block(kind, pending)
            yield Block("rule")
            kind, pending = None, []
            continue
        if match := HEADING.fullmatch(line):
            if kind:
                yield Block(kind, pending)
            yield Block("heading", [match.group(2)], level=len(match.group(1)))
            kind, pending = None, []
            continue
        line_kind, content = classify(line)
        if line_kind != kind:
            if kind:
                yield Block(kind, pending)
            kind, pending = line_kind, []
        pending.append(content)
    if pending and kind == "paragraph":
        yield Block(kind, pending)
