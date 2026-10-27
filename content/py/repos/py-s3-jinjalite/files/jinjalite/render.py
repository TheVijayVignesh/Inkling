"""Walk the node tree and produce text from a context."""

from collections import ChainMap

from jinjalite.errors import UndefinedError
from jinjalite.filters import apply
from jinjalite.parser import For, If, Text, Var, parse


def lookup(expr, scope):
    """Resolve a dotted name such as user.name in the scope."""
    head, *rest = expr.split(".")
    if head not in scope:
        raise UndefinedError(f"{head!r} is not defined")
    value = scope[head]
    for part in rest:
        value = value[part] if isinstance(value, dict) else getattr(value, part)
    return value


def operand(text, scope):
    """A quoted string, an integer, or a name to look up."""
    text = text.strip()
    if len(text) >= 2 and text[0] == text[-1] and text[0] in "\"'":
        return text[1:-1]
    if text.isdigit():
        return int(text)
    return lookup(text, scope)


def evaluate(test, scope):
    """Truth of `x`, `not x`, `a == b` or `a != b`."""
    for symbol in ("==", "!="):
        if symbol in test:
            left, right = test.split(symbol, 1)
            same = operand(left, scope) == operand(right, scope)
            return same if symbol == "==" else not same
    if test.startswith("not "):
        return not evaluate(test[4:], scope)
    return bool(lookup(test.strip(), scope))


def render_nodes(nodes, scope):
    out = []
    for node in nodes:
        match node:
            case Text(text=text):
                out.append(text)
            case Var(expr=expr, filters=filters):
                value = lookup(expr, scope)
                for name in filters:
                    value = apply(name, value)
                out.append(str(value))
            case For(name=name, iterable=iterable, body=body):
                for item in lookup(iterable, scope):
                    inner = scope
                    inner[name] = item
                    out.append(render_nodes(body, inner))
            case If(test=test, body=body, orelse=orelse):
                branch = body if evaluate(test, scope) else orelse
                out.append(render_nodes(branch, scope))
    return "".join(out)


def render(source, context):
    """Render template text with a dict of variables."""
    return render_nodes(parse(source), ChainMap(dict(context)))
