"""A base class that builds dataclass instances from plain dicts, checking types and constraints."""

from dataclasses import MISSING, dataclass, fields
from enum import Enum
from types import NoneType, UnionType
from typing import Annotated, Union, get_args, get_origin, get_type_hints

from validate.errors import FieldError, ValidationError


def coerce(value, hint):
    """Convert `value` to the type described by `hint`, or raise ValueError."""
    origin = get_origin(hint)
    if origin is Annotated:
        base, *extras = get_args(hint)
        result = coerce(value, base)
        for extra in extras:
            extra.check(result)
        return result
    if origin in (Union, UnionType):
        options = [option for option in get_args(hint) if option is not NoneType]
        if value is None and len(options) < len(get_args(hint)):
            return None
        for option in options:
            try:
                return coerce(value, option)
            except ValueError:
                continue
        raise ValueError("matches none of the allowed types")
    if origin is list:
        if not isinstance(value, list):
            raise ValueError("must be a list")
        (item_hint,) = get_args(hint)
        items = []
        for index, item in enumerate(value):
            try:
                items.append(coerce(item, item_hint))
            except ValueError as err:
                raise ValueError(f"item {index}: {err}") from None
        return items
    if hint is bool:
        return bool(value)
    if hint is int:
        if isinstance(value, bool):
            raise ValueError("must be an integer")
        try:
            return int(value)
        except (TypeError, ValueError):
            raise ValueError("must be an integer") from None
    if hint is str:
        if not isinstance(value, str):
            raise ValueError("must be a string")
        return value
    if isinstance(hint, type) and issubclass(hint, Enum):
        return hint(value)
    raise TypeError(f"unsupported type {hint!r}")


@dataclass
class Model:
    @classmethod
    def from_dict(cls, data):
        hints = get_type_hints(cls, include_extras=True)
        values = {}
        errors = []
        for field in fields(cls):
            if field.name not in data:
                if field.default is MISSING and field.default_factory is MISSING:
                    errors.append(FieldError(field.name, "is required"))
                continue
            try:
                values[field.name] = coerce(data[field.name], hints[field.name])
            except ValueError as err:
                errors.append(FieldError(field.name, str(err)))
        if errors:
            raise ValidationError(errors)
        return cls(**values)
