"""Turn program text into data: a tokenizer and a recursive reader."""

import re
from dataclasses import dataclass

from lispy.errors import LispSyntaxError

TOKEN = re.compile(r"""\s*(?:;[^\n]*|(?P<tok>[()']|"(?:\\.|[^"\\])*"|[^\s()';"]+))""")


@dataclass(frozen=True)
class Symbol:
    name: str


def tokenize(source):
    """Return the tokens of `source`; comments run from ';' to the end of the line."""
    tokens = []
    position = 0
    while position < len(source):
        match = TOKEN.match(source, position)
        if match is None:
            if source[position:].strip():
                raise LispSyntaxError(f"cannot read the text at offset {position}")
            break
        if match["tok"] is not None:
            tokens.append(match["tok"])
        position = match.end()
    return tokens


def atom(token):
    """Convert one token to a string, number, boolean or Symbol."""
    if token.startswith('"'):
        return token[1:-1].replace('\\"', '"').replace("\\n", "\n")
    if token in ("#t", "#f"):
        return token == "#t"
    for kind in (int, float):
        try:
            return kind(token)
        except ValueError:
            pass
    return Symbol(token)


class Reader:
    def __init__(self, tokens):
        self.tokens = tokens
        self.position = 0

    def peek(self):
        if self.position < len(self.tokens):
            return self.tokens[self.position]
        return None

    def read(self):
        """Read one expression; lists become Python lists."""
        token = self.peek()
        if token is None:
            raise LispSyntaxError("unexpected end of input")
        self.position += 1
        match token:
            case "(":
                items = []
                while self.peek() != ")":
                    items.append(self.read())
                self.position += 1
                return items
            case ")":
                raise LispSyntaxError("unexpected )")
            case "'":
                return [Symbol("quote"), self.read()]
            case _:
                return atom(token)

    def at_end(self):
        return self.position >= len(self.tokens)


def read_all(source):
    """Every top-level expression in `source`, in order."""
    reader = Reader(tokenize(source))
    forms = []
    while not reader.at_end():
        forms.append(reader.read())
    return forms
