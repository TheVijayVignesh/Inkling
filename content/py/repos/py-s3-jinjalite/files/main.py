"""Command line: python main.py TEMPLATE CONTEXT.json [--check]"""

import argparse
import json
import sys
from pathlib import Path

from jinjalite.errors import TemplateError
from jinjalite.parser import parse
from jinjalite.render import render


def build_parser():
    parser = argparse.ArgumentParser(prog="jinjalite", description="Render a template with a JSON context.")
    parser.add_argument("template", help="path of the template file")
    parser.add_argument("context", help="path of a JSON file with the variables")
    parser.add_argument("--check", action="store_true", help="only parse the template")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    source = Path(args.template).read_text(encoding="utf-8")
    context = json.loads(Path(args.context).read_text(encoding="utf-8"))
    try:
        if args.check:
            parse(source)
            print("template ok")
        else:
            print(render(source, context), end="")
    except TemplateError as err:
        print(f"error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
