"""Durations and relative times for people."""

UNITS = (
    ("year", 365 * 24 * 3600),
    ("day", 24 * 3600),
    ("hour", 3600),
    ("minute", 60),
    ("second", 1),
)


def precisedelta(seconds, parts=2):
    """3725 -> '1 hour, 2 minutes': the `parts` largest non-zero units."""
    remaining = int(seconds)
    pieces = []
    for name, size in UNITS:
        count, remaining = divmod(remaining, size)
        if count:
            plural = "" if count == 1 else "s"
            pieces.append(f"{count} {name}{plural}")
    return ", ".join(pieces[:parts]) or "0 seconds"


def clock(seconds):
    """3725 -> '1:02:05'."""
    minutes, secs = divmod(int(seconds), 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours}:{minutes:02d}:{secs:02d}"


def naturaltime(then, now, *, parts=1):
    """Describe `then` relative to `now` (both datetime objects)."""
    seconds = int((now - then).total_seconds())
    if abs(seconds) < 5:
        return "just now"
    text = precisedelta(abs(seconds), parts=parts)
    return f"in {text}" if seconds < 0 else f"{text} ago"
