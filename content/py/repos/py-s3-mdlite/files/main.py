"""Command line: python main.py FILE.md [--title TEXT] [--toc] [--stats]"""

import argparse
import sys
from pathlib import Path

from mdlite.render import render_document
from mdlite.stats import summary


def build_parser():
    parser = argparse.ArgumentParser(prog="mdlite", description="Convert a Markdown subset to HTML.")
    parser.add_argument("path", help="Markdown file to convert")
    parser.add_argument("--title", help="add an <h1> with this text")
    parser.add_argument("--toc", action="store_true", help="add a table of contents")
    parser.add_argument("--stats", action="store_true", help="print word statistics after the HTML")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        text = Path(args.path).read_text(encoding="utf-8")
    except FileNotFoundError:
        print(f"mdlite: no such file: {args.path}", file=sys.stderr)
        return 2
    print(render_document(text, title=args.title, with_toc=args.toc))
    if args.stats:
        print(summary(text))
    return 0


if __name__ == "__main__":
    sys.exit(main())
