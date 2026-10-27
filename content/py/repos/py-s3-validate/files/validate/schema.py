"""The record types of the demo: a user with a role."""

from dataclasses import dataclass, field
from enum import Enum
from typing import Annotated

from validate.fields import Length, Pattern, Range
from validate.model import Model


class Role(Enum):
    ADMIN = "admin"
    EDITOR = "editor"
    VIEWER = "viewer"


@dataclass
class User(Model):
    name: Annotated[str, Length(1, 40)]
    email: Annotated[str, Pattern(r"[^@\s]+@[^@\s]+\.[a-z]+")]
    age: Annotated[int, Range(0, 150)]
    active: bool = True
    role: Role = Role.VIEWER
    tags: list[str] = field(default_factory=list)
    nickname: str | None = None
