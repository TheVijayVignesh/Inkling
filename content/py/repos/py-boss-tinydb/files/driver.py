"""Inkling driver (not part of TinyDB).

Runs regular-expression queries on the "name" field of databases held in
memory and prints, for each query, the names worked out by hand beside the
names the library returns. Queries on the same database run one after the
other, in the order listed.
"""
import re

from tinydb import Query, TinyDB
from tinydb.storages import MemoryStorage

PEOPLE = ["John", "johnny", "Joan", "JOHNSON", "Mary"]


def make_db():
    db = TinyDB(storage=MemoryStorage)
    for name in PEOPLE:
        db.insert({"name": name})
    return db


def show(label, db, query, by_hand):
    got = [doc["name"] for doc in db.search(query)]
    print(f"{label:<32} {', '.join(by_hand) or '-':<26} {', '.join(got) or '-'}")


def main():
    User = Query()
    print(f"{'query on name':<32} {'by hand':<26} library")

    print("-- database A: one query")
    db = make_db()
    show("match 'john'", db, User.name.matches("john"), ["johnny"])

    print("-- database B: two queries, in this order")
    db = make_db()
    show("match 'john', IGNORECASE", db,
         User.name.matches("john", flags=re.IGNORECASE),
         ["John", "johnny", "JOHNSON"])
    show("match 'john'", db, User.name.matches("john"), ["johnny"])

    print("-- database C: two queries, in this order")
    db = make_db()
    show("find 'OHN' anywhere", db, User.name.search("OHN"), ["JOHNSON"])
    show("find 'OHN' anywhere, IGNORECASE", db,
         User.name.search("OHN", flags=re.IGNORECASE),
         ["John", "johnny", "JOHNSON"])


if __name__ == "__main__":
    main()
