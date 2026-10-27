import sqlite3
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from validate.errors import ValidationError
from validate.model import coerce
from validate.schema import Role, User
from validate.store import UserStore

GOOD = {"name": "Ada", "email": "ada@example.org", "age": 36}


class CoerceTests(unittest.TestCase):
    def test_int_from_text(self):
        self.assertEqual(coerce("42", int), 42)

    def test_bool_is_not_an_int(self):
        with self.assertRaises(ValueError):
            coerce(True, int)

    def test_optional(self):
        self.assertIsNone(coerce(None, str | None))
        self.assertEqual(coerce("x", str | None), "x")

    def test_list_items_are_checked(self):
        with self.assertRaisesRegex(ValueError, "item 1"):
            coerce(["a", 2], list[str])


class ModelTests(unittest.TestCase):
    def test_defaults(self):
        user = User.from_dict(GOOD)
        self.assertEqual((user.active, user.role, user.tags, user.nickname), (True, Role.VIEWER, [], None))

    def test_all_errors_are_collected(self):
        with self.assertRaises(ValidationError) as caught:
            User.from_dict({"name": "", "email": "bad", "age": 500})
        self.assertEqual(len(caught.exception), 3)

    def test_missing_field(self):
        with self.assertRaises(ValidationError) as caught:
            User.from_dict({"name": "x"})
        self.assertEqual([e.field for e in caught.exception.errors], ["email", "age"])

    def test_enum_value(self):
        self.assertIs(User.from_dict({**GOOD, "role": "admin"}).role, Role.ADMIN)


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.store = UserStore()

    def tearDown(self):
        self.store.close()

    def test_find_orders_by_age(self):
        self.store.add(User.from_dict({**GOOD, "name": "B", "email": "b@x.org", "age": 50}))
        self.store.add(User.from_dict(GOOD))
        self.assertEqual(self.store.find(), [("Ada", 36), ("B", 50)])

    def test_duplicate_email(self):
        self.store.add(User.from_dict(GOOD))
        with self.assertRaises(sqlite3.IntegrityError):
            self.store.add(User.from_dict(GOOD))


if __name__ == "__main__":
    unittest.main()
