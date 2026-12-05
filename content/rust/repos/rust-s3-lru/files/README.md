# lru

A least-recently-used cache. `LruCache<K, V>` keeps at most `capacity` entries; when it is full and a new key arrives, the entry
that was used longest ago is evicted.

* `list.rs`: `Chain`, a doubly linked list stored in a `Vec`. Links are indexes, and freed slots are reused.
* `cache.rs`: `LruCache`, a `HashMap` from key to slot index plus a `Chain` that orders the slots by recency.
* `stats.rs`: counters for hits, misses and evictions.
* `script.rs` and `main.rs`: a tiny scripting language to try the cache by hand.

```
cargo run -- update.script
cargo run -- churn.script
cargo test
```

Rules:

* `get` and `put` make an entry the most recently used. `peek` reads without changing the order.
* Putting a key that is already in the cache replaces its value and evicts nothing, even when the cache is full.
* Putting a new key into a full cache evicts exactly one entry: the least recently used. `put` returns it.
* The cache never holds more than `capacity` entries.
