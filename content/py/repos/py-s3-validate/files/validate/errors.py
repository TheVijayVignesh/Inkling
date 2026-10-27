"""Validation reports every problem at once, not just the first."""

from dataclasses import dataclass


@dataclass(frozen=True)
class FieldError:
    field: str
    message: str

    def __str__(self):
        return f"{self.field}: {self.message}"


class ValidationError(Exception):
    """Raised with all the FieldError objects found in one record."""

    def __init__(self, errors):
        self.errors = list(errors)
        super().__init__("; ".join(str(e) for e in self.errors))

    def __len__(self):
        return len(self.errors)
