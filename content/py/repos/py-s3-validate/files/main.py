"""Command line: python main.py USERS.json [--min-age N] [--all]"""

import argparse
import json
import sqlite3
import sys
from pathlib import Path

from validate.errors import ValidationError
from validate.schema import User
from validate.store import UserStore


def build_parser():
    parser = argparse.ArgumentParser(prog="validate", description="Validate user records and list them.")
    parser.add_argument("path", help="JSON file holding a list of user objects")
    parser.add_argument("--min-age", type=int, default=0)
    parser.add_argument("--all", action="store_true", help="include inactive users")
    return parser


def load_users(records, store):
    """Validate each record and insert the good ones; print one line per record."""
    for number, record in enumerate(records, start=1):
        try:
            user = User.from_dict(record)
            store.add(user)
        except ValidationError as err:
            print(f"#{number} invalid ({len(err)}): {err}")
        except sqlite3.IntegrityError:
            print(f"#{number} duplicate email {record['email']}")
        else:
            print(f"#{number} ok {user.name} active={user.active} role={user.role.value}")


def main(argv=None):
    args = build_parser().parse_args(argv)
    records = json.loads(Path(args.path).read_text(encoding="utf-8"))
    store = UserStore()
    load_users(records, store)
    print("roles:", store.count_by_role())
    print("found:", store.find(min_age=args.min_age, active_only=not args.all))
    store.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
