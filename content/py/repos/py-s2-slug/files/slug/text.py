"""Turn titles and identifiers into slugs and back."""

import re
import unicodedata

from slug.rules import pluralise_word

_NOT_ALNUM = re.compile(r"[^a-z0-9]+")
_ACRONYM_END = re.compile(r"(?<=[A-Z])(?=[A-Z][a-z])")
_WORD_START = re.compile(r"(?<=[a-z0-9])(?=[A-Z])")
_SEPARATORS = re.compile(r"[_\s-]+")


def slugify(text, sep="-", max_length=None):
    """Lowercase ASCII words joined by `sep`; accents are dropped."""
    folded = unicodedata.normalize("NFKD", text)
    ascii_text = folded.encode("ascii", "ignore").decode("ascii")
    slug = _NOT_ALNUM.sub(sep, ascii_text.lower()).strip(sep)
    if max_length is not None and len(slug) > max_length:
        slug = slug[:max_length].rstrip(sep)
    return slug


def snake_case(name):
    """HTTPServerError -> http_server_error."""
    spaced = _ACRONYM_END.sub("_", name)
    spaced = _WORD_START.sub("_", spaced)
    return _SEPARATORS.sub("_", spaced).lower()


def camel_case(name, upper_first=False):
    """http_server_error -> httpServerError (or HttpServerError)."""
    words = [w for w in _SEPARATORS.split(name) if w]
    first, rest = words[0], words[1:]
    if upper_first:
        first = first.capitalize()
    return first + "".join(w.capitalize() for w in rest)


def plural_phrase(count, noun):
    """3, 'box' -> '3 boxes'; 1, 'box' -> '1 box'."""
    word = noun if count == 1 else pluralise_word(noun)
    return f"{count} {word}"
