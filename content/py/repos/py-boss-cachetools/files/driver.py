"""Inkling driver (not part of cachetools).

Wraps a function in two memoizing layers, each with its own cache (an inner
layer around the function, and an outer layer in front of the inner one),
makes three calls, clears the outer layer, and prints what each layer reports
beside the values worked out by hand.
"""
import sys

sys.path.insert(0, "src")  # the package lives in src/cachetools, as upstream

from cachetools import LRUCache, cached

inner_cache = LRUCache(maxsize=8)
outer_cache = LRUCache(maxsize=8)
runs = []


def square(n):
    runs.append(n)
    return n * n


def counts(info):
    return f"hits={info.hits} misses={info.misses} size={info.currsize}"


def main():
    inner = cached(inner_cache, info=True)(square)
    outer = cached(outer_cache, info=True)(inner)

    rows = []
    results = [outer(3), outer(3), outer(4)]
    rows.append(("results of 3, 3, 4", "9, 9, 16", ", ".join(map(str, results))))
    rows.append(("square really ran for", "3, 4", ", ".join(map(str, runs))))
    rows.append(("outer.cache is outer_cache", "True", str(outer.cache is outer_cache)))
    rows.append(("outer.cache_info()", "hits=1 misses=2 size=2", counts(outer.cache_info())))
    rows.append(("inner.cache_info()", "hits=0 misses=2 size=2", counts(inner.cache_info())))

    outer.cache_clear()
    rows.append(("after outer.cache_clear():", "", ""))
    rows.append(("  entries in outer_cache", "0", str(len(outer_cache))))
    rows.append(("  entries in inner_cache", "2", str(len(inner_cache))))
    rows.append(("  outer.cache_info()", "hits=0 misses=0 size=0", counts(outer.cache_info())))
    rows.append(("  inner.cache_info()", "hits=0 misses=2 size=2", counts(inner.cache_info())))

    print(f"{'what':<30} {'by hand':<24} library")
    for what, by_hand, got in rows:
        print(f"{what:<30} {by_hand:<24} {got}".rstrip())


if __name__ == "__main__":
    main()
