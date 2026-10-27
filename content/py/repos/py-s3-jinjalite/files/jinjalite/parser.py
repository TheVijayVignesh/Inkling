"""Turn tokens into a tree of nodes: Text, Var, For and If."""

from dataclasses import dataclass, field

from jinjalite.errors import TemplateSyntaxError
from jinjalite.lexer import tokenize


@dataclass
class Text:
    text: str


@dataclass
class Var:
    expr: str
    filters: list = field(default_factory=list)


@dataclass
class For:
    name: str
    iterable: str
    body: list


@dataclass
class If:
    test: str
    body: list
    orelse: list = field(default_factory=list)


class Parser:
    def __init__(self, tokens):
        self.tokens = tokens
        self.pos = 0

    def parse_until(self, stops):
        """Parse nodes until a block whose first word is in `stops`; return (nodes, that word)."""
        nodes = []
        while self.pos < len(self.tokens):
            token = self.tokens[self.pos]
            self.pos += 1
            if token.kind == "text":
                nodes.append(Text(token.value))
            elif token.kind == "var":
                nodes.append(self.parse_var(token))
            else:
                word, _, rest = token.value.partition(" ")
                if word in stops:
                    return nodes, word
                nodes.append(self.parse_block(word, rest.strip(), token))
        if stops:
            raise TemplateSyntaxError(f"missing {{% {stops[-1]} %}}")
        return nodes, None

    def parse_var(self, token):
        expr, *filters = (part.strip() for part in token.value.split("|"))
        if not expr:
            raise TemplateSyntaxError("empty {{ }} tag", token.line)
        return Var(expr, filters)

    def parse_block(self, word, rest, token):
        match word:
            case "for":
                name, found, iterable = rest.partition(" in ")
                if not found or not name.strip().isidentifier() or not iterable.strip():
                    raise TemplateSyntaxError(f"bad for tag: {rest!r}", token.line)
                body, _ = self.parse_until(("endfor",))
                return For(name.strip(), iterable.strip(), body)
            case "if":
                body, stop = self.parse_until(("else", "endif"))
                orelse = []
                if stop == "else":
                    orelse, _ = self.parse_until(("endif",))
                return If(rest, body, orelse)
            case _:
                raise TemplateSyntaxError(f"unknown tag {word!r}", token.line)


def parse(source):
    """Parse template text into a list of nodes."""
    nodes, _ = Parser(tokenize(source)).parse_until(())
    return nodes
