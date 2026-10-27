"""Parse, compare and bump versions written as major.minor.patch[-pre]."""

import re
from functools import total_ordering

from semver.errors import InvalidVersion

_PATTERN = re.compile(
    r"(?P<major>0|[1-9]\d*)\.(?P<minor>0|[1-9]\d*)\.(?P<patch>0|[1-9]\d*)"
    r"(?:-(?P<pre>[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?"
)


@total_ordering
class Version:
    def __init__(self, major, minor=0, patch=0, pre=()):
        self.major = major
        self.minor = minor
        self.patch = patch
        self.pre = tuple(pre)

    @classmethod
    def parse(cls, text):
        match = _PATTERN.fullmatch(text.strip())
        if match is None:
            raise InvalidVersion(text)
        pre = match["pre"].split(".") if match["pre"] else ()
        return cls(int(match["major"]), int(match["minor"]), int(match["patch"]), pre)

    def _core(self):
        return (self.major, self.minor, self.patch)

    def _pre_key(self):
        # Numbers sort before words, and numbers sort by value ("rc.2" < "rc.10").
        return tuple((0, int(p), "") if p.isdigit() else (1, 0, p) for p in self.pre)

    def __eq__(self, other):
        if not isinstance(other, Version):
            return NotImplemented
        return self._core() == other._core() and self.pre == other.pre

    def __lt__(self, other):
        if not isinstance(other, Version):
            return NotImplemented
        if self._core() != other._core():
            return self._core() < other._core()
        return self._pre_key() < other._pre_key()

    def __hash__(self):
        return hash((self._core(), self.pre))

    def bump(self, part):
        if part == "major":
            return Version(self.major + 1)
        if part == "minor":
            return Version(self.major, self.minor + 1)
        if part == "patch":
            return Version(self.major, self.minor, self.patch + 1)
        raise ValueError(f"cannot bump {part!r}")

    def __str__(self):
        text = f"{self.major}.{self.minor}.{self.patch}"
        return text + "-" + ".".join(self.pre) if self.pre else text

    def __repr__(self):
        return f"Version({str(self)!r})"
