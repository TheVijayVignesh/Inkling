"""Keep valid users in an in-memory SQLite database."""

import sqlite3

SCHEMA = """
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    age INTEGER NOT NULL,
    active INTEGER NOT NULL,
    role TEXT NOT NULL
)
"""


class UserStore:
    def __init__(self, path=":memory:"):
        self.conn = sqlite3.connect(path)
        with self.conn:
            self.conn.execute(SCHEMA)

    def add(self, user):
        """Insert one user and return its new id; a repeated email raises sqlite3.IntegrityError."""
        with self.conn:
            cursor = self.conn.execute(
                "INSERT INTO users (name, email, age, active, role) VALUES (?, ?, ?, ?, ?)",
                (user.name, user.email, user.age, int(user.active), user.role.value),
            )
        return cursor.lastrowid

    def find(self, *, min_age=0, active_only=True, role=None):
        """(name, age) pairs ordered by age then name."""
        sql = "SELECT name, age FROM users WHERE age >= ?"
        params = [min_age]
        if active_only:
            sql += " AND active = 1"
        if role is not None:
            sql += " AND role = ?"
            params.append(role.value)
        sql += " ORDER BY age, name"
        return [tuple(row) for row in self.conn.execute(sql, params)]

    def count_by_role(self):
        rows = self.conn.execute("SELECT role, COUNT(*) FROM users GROUP BY role ORDER BY role")
        return dict(rows.fetchall())

    def close(self):
        self.conn.close()
