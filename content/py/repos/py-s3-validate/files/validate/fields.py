"""Constraints that go inside Annotated[...]: each has a check(value) that raises ValueError."""

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Range:
    low: float
    high: float

    def check(self, value):
        if not self.low <= value <= self.high:
            raise ValueError(f"must be between {self.low} and {self.high}")


@dataclass(frozen=True)
class Length:
    low: int
    high: int

    def check(self, value):
        if not self.low <= len(value) <= self.high:
            raise ValueError(f"length must be {self.low} to {self.high}")


@dataclass(frozen=True)
class Pattern:
    regex: str

    def check(self, value):
        if re.fullmatch(self.regex, value) is None:
            raise ValueError("does not look right")
