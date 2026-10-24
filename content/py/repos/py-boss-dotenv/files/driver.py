"""Inkling driver (not part of python-dotenv).

Parses a small .env text held in memory and prints, for each line, the value
worked out by hand beside the value the library returns.
"""
import io
import sys

sys.path.insert(0, "src")  # the package lives in src/dotenv, as upstream

from dotenv import dotenv_values

ENV_TEXT = (
    "NAME=inkling\n"
    "GREETING=hello  # a friendly word\n"
    "PADDED=  padded\n"
    "EMPTY=\n"
    "EMPTY_NOTE= # left blank on purpose\n"
    "EMPTY_TAB=\t# a tab before the hash\n"
    "HASH_VALUE=#not-a-comment\n"
    "MIXED=a#b\n"
    'QUOTED=""  # an empty quoted value\n'
    "LAST=done\n"
)

BY_HAND = {
    "NAME": "inkling",
    "GREETING": "hello",
    "PADDED": "padded",
    "EMPTY": "",
    "EMPTY_NOTE": "",
    "EMPTY_TAB": "",
    "HASH_VALUE": "#not-a-comment",
    "MIXED": "a#b",
    "QUOTED": "",
    "LAST": "done",
}


def main():
    values = dotenv_values(stream=io.StringIO(ENV_TEXT))
    print(f"{'line in .env':<40} {'by hand':<18} library")
    for line in ENV_TEXT.splitlines():
        key = line.split("=", 1)[0]
        print(f"{line!r:<40} {BY_HAND[key]!r:<18} {values.get(key)!r}")


if __name__ == "__main__":
    main()
