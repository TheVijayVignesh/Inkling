"""Command line: python main.py [FILE] [-e EXPRESSION]; without either, read the program from standard input."""

import argparse
import sys
from pathlib import Path

from lispy.builtins import standard_env
from lispy.errors import LispError
from lispy.evaluator import evaluate
from lispy.reader import read_all


def run(source, env):
    """Evaluate each top-level form; a failing form prints its error and the rest still run."""
    for form in read_all(source):
        try:
            evaluate(form, env)
        except LispError as err:
            print(f"error: {err}")


def build_parser():
    parser = argparse.ArgumentParser(prog="lispy", description="A tiny Lisp interpreter.")
    parser.add_argument("file", nargs="?", help="program file; standard input when omitted")
    parser.add_argument("-e", "--expr", help="evaluate this text instead of a file")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.expr is not None:
        source = args.expr
    elif args.file is not None:
        source = Path(args.file).read_text(encoding="utf-8")
    else:
        source = sys.stdin.read()
    try:
        run(source, standard_env())
    except LispError as err:
        print(f"syntax error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
