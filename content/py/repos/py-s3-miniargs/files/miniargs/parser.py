"""A small command-line parser: options, positionals and subcommands."""

from dataclasses import dataclass

from miniargs.actions import ACTIONS
from miniargs.errors import ArgumentError, UnknownCommand
from miniargs.namespace import Namespace

DEFAULTS = {"append": [], "count": 0, "store_true": False}


@dataclass
class Argument:
    flags: tuple
    dest: str
    action: str
    default: object
    kind: type
    help: str = ""

    @property
    def positional(self):
        return not self.flags[0].startswith("-")

    def initial(self):
        """The value the namespace holds before any option is seen."""
        return self.default


def is_number(text):
    try:
        float(text)
    except ValueError:
        return False
    return True


def looks_like_option(token):
    """'-v' and '--name' are options; '-' and '-4' are values."""
    return token.startswith("-") and token != "-" and not is_number(token)


class Parser:
    def __init__(self, prog):
        self.prog = prog
        self.arguments = []
        self.options = {}
        self.positionals = []
        self.subparsers = {}

    def add_argument(self, *flags, action="store", default=None, type=str, help=""):
        if action not in ACTIONS:
            raise ValueError(f"unknown action {action!r}")
        name = max(flags, key=len) if flags[0].startswith("-") else flags[0]
        dest = name.lstrip("-").replace("-", "_")
        if default is None:
            default = DEFAULTS.get(action)
        argument = Argument(flags, dest, action, default, type, help)
        self.arguments.append(argument)
        if argument.positional:
            self.positionals.append(argument)
        else:
            for flag in flags:
                self.options[flag] = argument
        return argument

    def add_subcommand(self, name):
        sub = Parser(f"{self.prog} {name}")
        self.subparsers[name] = sub
        return sub

    def usage(self):
        parts = [f"usage: {self.prog}"]
        if self.options:
            parts.append("[options]")
        if self.subparsers:
            parts.append("{" + ",".join(self.subparsers) + "}")
        parts.extend(arg.dest.upper() for arg in self.positionals)
        return " ".join(parts)

    def parse(self, argv):
        namespace = Namespace()
        self._parse_into(iter(argv), namespace)
        return namespace

    def _parse_into(self, items, namespace):
        for argument in self.arguments:
            setattr(namespace, argument.dest, argument.initial())
        waiting = list(self.positionals)
        for token in items:
            if token == "--":
                for value in items:
                    self._positional(waiting, value, namespace)
                break
            if looks_like_option(token):
                self._option(token, items, namespace)
            elif self.subparsers:
                self._dispatch(token, items, namespace)
                return
            else:
                self._positional(waiting, token, namespace)
        if self.subparsers:
            raise ArgumentError("a command is required", self.usage())
        if waiting:
            names = ", ".join(arg.dest for arg in waiting)
            raise ArgumentError(f"missing argument: {names}", self.usage())

    def _dispatch(self, command, items, namespace):
        sub = self.subparsers.get(command)
        if sub is None:
            raise UnknownCommand(f"unknown command {command!r}", self.usage())
        namespace.command = command
        sub._parse_into(items, namespace)

    def _positional(self, waiting, value, namespace):
        if not waiting:
            raise ArgumentError(f"unexpected argument {value!r}", self.usage())
        argument = waiting.pop(0)
        setattr(namespace, argument.dest, self._convert(argument, argument.dest, value))

    def _option(self, token, items, namespace):
        if token[1] != "-" and len(token) > 2 and "=" not in token:
            for letter in token[1:]:
                self._option("-" + letter, items, namespace)
            return
        flag, equals, inline = token.partition("=")
        argument = self.options.get(flag)
        if argument is None:
            raise ArgumentError(f"unknown option {flag}", self.usage())
        run = ACTIONS[argument.action]
        if run.takes_value:
            value = inline if equals else next(items, None)
            if value is None:
                raise ArgumentError(f"{flag} needs a value", self.usage())
            run(namespace, argument.dest, self._convert(argument, flag, value))
        elif equals:
            raise ArgumentError(f"{flag} takes no value", self.usage())
        else:
            run(namespace, argument.dest)

    def _convert(self, argument, label, value):
        try:
            return argument.kind(value)
        except ValueError:
            raise ArgumentError(f"invalid {argument.kind.__name__} value for {label}: {value!r}", self.usage()) from None
