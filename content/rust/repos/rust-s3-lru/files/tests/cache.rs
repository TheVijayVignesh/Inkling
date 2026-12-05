use lru::LruCache;

#[test]
fn stores_and_finds_values() {
    let mut cache = LruCache::new(3);
    assert_eq!(cache.put("a", 1), None);
    assert_eq!(cache.put("b", 2), None);
    assert_eq!(cache.get(&"a"), Some(&1));
    assert_eq!(cache.get(&"z"), None);
    assert_eq!(cache.len(), 2);
}

#[test]
fn a_full_cache_evicts_the_least_recently_used_entry() {
    let mut cache = LruCache::new(2);
    cache.put("a", 1);
    cache.put("b", 2);
    assert_eq!(cache.put("c", 3), Some(("a", 1)));
    assert_eq!(cache.keys().copied().collect::<Vec<_>>(), ["c", "b"]);
    assert_eq!(cache.peek(&"a"), None);
}

#[test]
fn reading_an_entry_protects_it_from_eviction() {
    let mut cache = LruCache::new(3);
    cache.put("a", 1);
    cache.put("b", 2);
    cache.put("c", 3);
    cache.get(&"b");
    assert_eq!(cache.keys().copied().collect::<Vec<_>>(), ["b", "c", "a"]);
    assert_eq!(cache.put("d", 4), Some(("a", 1)));
}

#[test]
fn peek_leaves_the_order_and_the_statistics_alone() {
    let mut cache = LruCache::new(2);
    cache.put("a", 1);
    cache.put("b", 2);
    assert_eq!(cache.peek(&"a"), Some(&1));
    assert_eq!(cache.keys().copied().collect::<Vec<_>>(), ["b", "a"]);
    assert_eq!(cache.stats().hits, 0);
}

#[test]
fn counts_hits_misses_and_evictions() {
    let mut cache = LruCache::new(1);
    cache.put(1, "x");
    cache.get(&1);
    cache.get(&2);
    cache.put(2, "y");
    let stats = cache.stats();
    assert_eq!((stats.hits, stats.misses, stats.evictions), (1, 1, 1));
    assert_eq!(stats.hit_rate(), Some(0.5));
}

#[test]
#[should_panic(expected = "at least one entry")]
fn zero_capacity_is_refused() {
    let _ = LruCache::<u8, u8>::new(0);
}
