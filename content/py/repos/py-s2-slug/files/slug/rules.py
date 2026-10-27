"""Word lists and endings used when a noun changes its number."""

VOWELS = "aeiou"

# Nouns that do not follow the endings below.
IRREGULAR = {
    "person": "people",
    "child": "children",
    "mouse": "mice",
    "foot": "feet",
}

# Nouns that look the same in the singular and the plural.
UNCOUNTABLE = {"sheep", "fish", "series", "news"}

# Endings that take "es" instead of a plain "s".
SIBILANTS = ("s", "x", "z", "ch", "sh")


def pluralise_word(word):
    """Return the plural of one lowercase English noun."""
    if word in UNCOUNTABLE:
        return word
    if word in IRREGULAR:
        return IRREGULAR[word]
    if word.endswith("y"):
        return word[:-1] + "ies"
    if word.endswith(SIBILANTS):
        return word + "es"
    return word + "s"
