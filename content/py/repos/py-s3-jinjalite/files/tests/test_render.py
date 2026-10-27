import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from jinjalite.errors import TemplateSyntaxError, UndefinedError
from jinjalite.lexer import tokenize
from jinjalite.render import render


class TokenizeTests(unittest.TestCase):
    def test_kinds_in_order(self):
        kinds = [t.kind for t in tokenize("a {{ b }} c {% if d %}e{% endif %}")]
        self.assertEqual(kinds, ["text", "var", "text", "block", "text", "block"])

    def test_two_tags_on_one_line(self):
        values = [t.value for t in tokenize("{{ a }}-{{ b }}") if t.kind == "var"]
        self.assertEqual(values, ["a", "b"])

    def test_line_numbers(self):
        tokens = tokenize("one\n{{ x }}\ntwo")
        self.assertEqual([t.line for t in tokens], [1, 2, 2])


class RenderTests(unittest.TestCase):
    def test_variable_and_filter(self):
        self.assertEqual(render("Hi {{ name | upper }}!", {"name": "ada"}), "Hi ADA!")

    def test_dotted_lookup(self):
        self.assertEqual(render("{{ user.city }}", {"user": {"city": "Oslo"}}), "Oslo")

    def test_for_loop(self):
        self.assertEqual(render("{% for n in xs %}<{{ n }}>{% endfor %}", {"xs": [1, 2, 3]}), "<1><2><3>")

    def test_if_else(self):
        template = "{% if on %}yes{% else %}no{% endif %}"
        self.assertEqual(render(template, {"on": 0}), "no")
        self.assertEqual(render(template, {"on": 1}), "yes")

    def test_comparison(self):
        self.assertEqual(render('{% if k == "a" %}A{% endif %}', {"k": "a"}), "A")

    def test_filter_chain(self):
        self.assertEqual(render("{{ xs | sort | join }}", {"xs": [3, 1, 2]}), "1, 2, 3")


class ErrorTests(unittest.TestCase):
    def test_undefined_variable(self):
        with self.assertRaises(UndefinedError):
            render("{{ missing }}", {})

    def test_unknown_filter(self):
        with self.assertRaises(UndefinedError):
            render("{{ x | nope }}", {"x": 1})

    def test_missing_endfor(self):
        with self.assertRaises(TemplateSyntaxError):
            render("{% for x in xs %}", {"xs": []})


if __name__ == "__main__":
    unittest.main()
