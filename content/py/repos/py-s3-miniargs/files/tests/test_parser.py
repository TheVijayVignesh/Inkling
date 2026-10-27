import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from miniargs.errors import ArgumentError, UnknownCommand
from miniargs.parser import Parser


def make():
    parser = Parser("t")
    parser.add_argument("-v", "--verbose", action="count")
    parser.add_argument("--name", default="x")
    parser.add_argument("--tag", action="append")
    parser.add_argument("--flag", action="store_true")
    sub = parser.add_subcommand("go")
    sub.add_argument("n", type=int)
    return parser


class OptionTests(unittest.TestCase):
    def test_defaults(self):
        args = make().parse(["go", "1"])
        self.assertEqual((args.verbose, args.name, args.tag, args.flag), (0, "x", [], False))

    def test_count_and_cluster(self):
        self.assertEqual(make().parse(["-vv", "-v", "go", "1"]).verbose, 3)

    def test_value_forms(self):
        args = make().parse(["--name", "a", "--tag=b", "--tag", "c", "go", "2"])
        self.assertEqual((args.name, args.tag), ("a", ["b", "c"]))


class PositionalTests(unittest.TestCase):
    def test_negative_number_is_a_value(self):
        self.assertEqual(make().parse(["go", "-5"]).n, -5)

    def test_double_dash(self):
        self.assertEqual(make().parse(["go", "--", "-7"]).n, -7)

    def test_command_recorded(self):
        self.assertEqual(make().parse(["go", "3"]).command, "go")


class ErrorTests(unittest.TestCase):
    def test_unknown_option(self):
        with self.assertRaises(ArgumentError):
            make().parse(["--nope", "go", "1"])

    def test_unknown_command_is_an_argument_error(self):
        with self.assertRaises(UnknownCommand) as caught:
            make().parse(["stop"])
        self.assertIsInstance(caught.exception, ArgumentError)

    def test_bad_int(self):
        with self.assertRaisesRegex(ArgumentError, "invalid int"):
            make().parse(["go", "x"])

    def test_missing_value(self):
        with self.assertRaises(ArgumentError):
            make().parse(["--name"])


if __name__ == "__main__":
    unittest.main()
