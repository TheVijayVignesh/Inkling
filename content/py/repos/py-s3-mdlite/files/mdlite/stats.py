"""Word statistics for the text blocks of a document."""

import re
from collections import Counter

from mdlite.blocks import blocks

WORD = re.compile(r"[A-Za-z']+")
TEXT_KINDS = {"paragraph", "list", "olist", "quote"}


def word_counts(text):
    """A Counter of lower-case words found in paragraphs, lists and quotes (not headings or code)."""
    counts = Counter()
    for block in blocks(text):
        if block.kind in TEXT_KINDS:
            for line in block.lines:
                counts.update(word.lower() for word in WORD.findall(line))
    return counts


def summary(text, top=3):
    counts = word_counts(text)
    total = sum(counts.values())
    common = ", ".join(f"{word}={number}" for word, number in counts.most_common(top))
    return f"{total} words, {len(counts)} distinct; top: {common}"
