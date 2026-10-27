"""Numbers for people: byte sizes, thousands separators, ordinals."""

SUFFIXES = ("B", "KiB", "MiB", "GiB", "TiB")
ORDINAL_ENDINGS = {1: "st", 2: "nd", 3: "rd"}


def naturalsize(num_bytes, decimals=1):
    """1536 -> '1.5 KiB'; sizes below 1024 stay in bytes."""
    size = float(num_bytes)
    index = 0
    while abs(size) >= 1024 and index < len(SUFFIXES) - 1:
        size /= 1024
        index += 1
    if index == 0:
        return f"{int(size)} B"
    return f"{size:.{decimals}f} {SUFFIXES[index]}"


def intcomma(number):
    """1234567 -> '1,234,567'."""
    return f"{number:,}"


def ordinal(number):
    """1 -> '1st', 12 -> '12th', 23 -> '23rd'."""
    if number % 10 in (11, 12, 13):
        ending = "th"
    else:
        ending = ORDINAL_ENDINGS.get(number % 10, "th")
    return f"{number}{ending}"
