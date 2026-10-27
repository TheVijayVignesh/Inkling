"""Split template text into text, {{ variable }} and {% block %} tokens."""

import re
from dataclasses import dataclass

from jinjalite.errors import TemplateSyntaxError

TAG = re.compile(r"\{\{(?P<var>.*?)\}\}|\{%(?P<block>.*?)%\}", re.DOTALL)


@dataclass(frozen=True)
class Token:
    kind: str  # "text", "var" or "block"
    value: str
    line: int


def line_of(source, index):
    """The 1-based line number of the character at `index`."""
    return source.count("\n", 0, index) + 1


def check_text(value, line):
    """Text between tags must not hold a tag opener: that tag was never closed."""
    for opener in ("{{", "{%"):
        if opener in value:
            raise TemplateSyntaxError(f"unclosed tag {opener!r}", line)


def tokenize(source):
    """Return the tokens of `source` in order."""
    tokens = []
    position = 0
    for match in TAG.finditer(source):
        if match.start() > position:
            text = source[position : match.start()]
            check_text(text, line_of(source, position))
            tokens.append(Token("text", text, line_of(source, position)))
        kind = "var" if match.group("var") is not None else "block"
        tokens.append(Token(kind, match.group(kind).strip(), line_of(source, match.start())))
        position = match.end()
    if position < len(source):
        text = source[position:]
        check_text(text, line_of(source, position))
        tokens.append(Token("text", text, line_of(source, position)))
    return tokens
