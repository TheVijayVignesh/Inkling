import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from mdlite.blocks import blocks
from mdlite.inline import render_inline
from mdlite.render import render_document
from mdlite.stats import summary, word_counts
from mdlite.toc import anchor, headings


class InlineTests(unittest.TestCase):
    def test_bold_and_italic(self):
        self.assertEqual(render_inline("**a** and *b*"), "<strong>a</strong> and <em>b</em>")

    def test_two_bold_spans(self):
        self.assertEqual(render_inline("**a** x **b**"), "<strong>a</strong> x <strong>b</strong>")

    def test_code_is_protected(self):
        self.assertEqual(render_inline("`**x**`"), "<code>**x**</code>")

    def test_html_is_escaped(self):
        self.assertEqual(render_inline("a < b & c"), "a &lt; b &amp; c")

    def test_link(self):
        self.assertEqual(render_inline("[t](http://x.org)"), '<a href="http://x.org">t</a>')


class BlockTests(unittest.TestCase):
    def kinds(self, text):
        return [(b.kind, b.lines) for b in blocks(text)]

    def test_heading_level(self):
        (block,) = list(blocks("### Title ###\n"))
        self.assertEqual((block.kind, block.level, block.lines), ("heading", 3, ["Title"]))

    def test_paragraph_ends_at_blank_line(self):
        self.assertEqual(self.kinds("a\nb\n\nc\n\n"), [("paragraph", ["a", "b"]), ("paragraph", ["c"])])

    def test_list_then_paragraph(self):
        self.assertEqual(self.kinds("- x\n- y\n\ntext\n\n"), [("list", ["x", "y"]), ("paragraph", ["text"])])

    def test_numbered_list(self):
        self.assertEqual(self.kinds("1. a\n2) b\n\n"), [("olist", ["a", "b"])])

    def test_rule_ends_a_paragraph(self):
        self.assertEqual(self.kinds("a\n---\nb\n\n"), [("paragraph", ["a"]), ("rule", []), ("paragraph", ["b"])])

    def test_code_fence(self):
        self.assertEqual(self.kinds("```\n# not a heading\n```\n"), [("code", ["# not a heading"])])


class DocumentTests(unittest.TestCase):
    def test_anchor(self):
        self.assertEqual(anchor("Next steps!"), "next-steps")

    def test_headings_are_lazy(self):
        self.assertEqual(next(headings("# A\n\ntext\n\n## B\n\n")), (1, "A", "a"))

    def test_document(self):
        html = render_document("# Hi\n\nsome *text*\n\n")
        self.assertEqual(html, '<h1 id="hi">Hi</h1>\n<p>some <em>text</em></p>')


class StatsTests(unittest.TestCase):
    def test_counts_skip_code_and_headings(self):
        counts = word_counts("# Title words\n\nred red blue\n\n```\nred\n```\n\n")
        self.assertEqual(dict(counts), {"red": 2, "blue": 1})

    def test_summary(self):
        self.assertEqual(summary("a b a\n\n"), "3 words, 2 distinct; top: a=2, b=1")


if __name__ == "__main__":
    unittest.main()
