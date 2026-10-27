import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from lispy.builtins import standard_env, to_text
from lispy.errors import LispNameError, LispSyntaxError, LispTypeError
from lispy.evaluator import evaluate
from lispy.reader import Symbol, read_all, tokenize


def run(source):
    env = standard_env()
    result = None
    for form in read_all(source):
        result = evaluate(form, env)
    return result


class ReaderTests(unittest.TestCase):
    def test_tokens(self):
        self.assertEqual(tokenize("(+ 1 'a) ; note"), ["(", "+", "1", "'", "a", ")"])

    def test_nested_lists(self):
        self.assertEqual(read_all("(a (b 2))"), [[Symbol("a"), [Symbol("b"), 2]]])

    def test_quote_sugar(self):
        self.assertEqual(read_all("'x"), [[Symbol("quote"), Symbol("x")]])

    def test_unclosed_list(self):
        with self.assertRaises(LispSyntaxError):
            read_all("(1 2")

    def test_stray_close(self):
        with self.assertRaises(LispSyntaxError):
            read_all(")")


class EvalTests(unittest.TestCase):
    def test_arithmetic(self):
        self.assertEqual(run("(+ 1 (* 2 3))"), 7)

    def test_if_and_comparison(self):
        self.assertEqual(run("(if (< 1 2) 10 20)"), 10)

    def test_define_and_recursion(self):
        self.assertEqual(run("(define f (lambda (n) (if (< n 2) 1 (* n (f (- n 1)))))) (f 5)"), 120)

    def test_lambda_call(self):
        self.assertEqual(run("((lambda (x y) (- x y)) 9 4)"), 5)

    def test_wrong_argument_count(self):
        with self.assertRaises(LispTypeError):
            run("((lambda (x) x) 1 2)")

    def test_unbound_symbol(self):
        with self.assertRaises(LispNameError):
            run("nothing")

    def test_set_changes_the_defining_scope(self):
        self.assertEqual(run("(define a 1) (set! a 2) a"), 2)

    def test_lists(self):
        self.assertEqual(to_text(run("(map (lambda (x) (+ x 1)) (list 1 2))")), "(2 3)")


if __name__ == "__main__":
    unittest.main()
