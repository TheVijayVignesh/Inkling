import sys

from miniargs.errors import ArgumentError
from miniargs.parser import Parser


def build():
    parser = Parser("tool")
    parser.add_argument("-v", "--verbose", action="count")
    parser.add_argument("--tag", action="append")
    parser.add_argument("--name", default="world")
    total = parser.add_subcommand("sum")
    total.add_argument("x", type=int)
    total.add_argument("y", type=int)
    greet = parser.add_subcommand("greet")
    greet.add_argument("--shout", action="store_true")
    return parser


def run(parser, argv):
    args = parser.parse(argv)
    if args.command == "sum":
        print(f"{args.x} + {args.y} = {args.x + args.y}")
    else:
        text = f"hello {args.name}"
        print(text.upper() if args.shout else text)
    return args


def main(argv):
    parser = build()
    first = run(parser, argv)
    print(first)
    second = run(parser, ["--tag", "z", "greet", "--shout"])
    print("tags:", first.tag, second.tag)
    for bad in (["sum", "1", "two"], ["--oops"], ["frobnicate"], []):
        try:
            parser.parse(bad)
        except ArgumentError as err:
            print(f"{type(err).__name__}: {err.message}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
