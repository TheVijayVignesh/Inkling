"""Read INI-style text into a dict of sections, converting values."""

from tinyini.errors import DuplicateSection, IniError

TRUE_WORDS = {"yes", "true", "on"}
FALSE_WORDS = {"no", "false", "off"}


def convert(raw):
    """Turn the text of a value into a bool, int, float or str."""
    lowered = raw.lower()
    if lowered in TRUE_WORDS:
        return True
    if lowered in FALSE_WORDS:
        return False
    for kind in (int, float):
        try:
            return kind(raw)
        except ValueError:
            pass
    return raw


def strip_inline_comment(value):
    """Cut a trailing comment that starts after a space: 'a ; note' -> 'a'."""
    for marker in (" ;", " #"):
        cut = value.find(marker)
        if cut != -1:
            value = value[:cut]
    return value.strip()


def parse_line(line, number):
    """Return ('section', name), ('pair', key, value) or None for a blank or comment line."""
    text = line.strip()
    if not text or text[0] in "#;":
        return None
    if text.startswith("["):
        if not text.endswith("]"):
            raise IniError(number, "unclosed section header")
        return ("section", text[1:-1].strip())
    if "=" not in text:
        raise IniError(number, f"expected key = value, got {text!r}")
    key, value = text.split("=")[:2]
    return ("pair", key.strip(), strip_inline_comment(value.strip()))


def loads(text):
    """Parse INI text; a dict of {section: {key: value}}."""
    data = {}
    section = None
    for number, line in enumerate(text.splitlines(), start=1):
        item = parse_line(line, number)
        if item is None:
            continue
        if item[0] == "section":
            section = item[1]
            if section in data:
                raise DuplicateSection(number, f"section [{section}] appears twice")
            data[section] = {}
        elif section is None:
            raise IniError(number, "key outside any section")
        else:
            _, key, value = item
            data[section][key] = convert(value)
    return data


def load(path):
    with open(path, encoding="utf-8") as handle:
        return loads(handle.read())
