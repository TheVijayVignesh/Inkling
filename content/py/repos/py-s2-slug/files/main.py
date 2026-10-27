from slug.text import camel_case, plural_phrase, slugify, snake_case

TITLES = ["Hello, World!", "  Café au lait  ", "Rock & Roll -- 2024 edition"]
for title in TITLES:
    print(f"{title!r:32} -> {slugify(title)}")

print(slugify("A very long title indeed", max_length=10))

for name in ["HTTPServerError", "userName", "already_snake"]:
    print(snake_case(name), camel_case(snake_case(name)))

for count, noun in [(1, "box"), (2, "box"), (3, "city"), (2, "child"), (5, "sheep"), (4, "day")]:
    print(plural_phrase(count, noun))
