//! The cache: a hash map for lookup and a chain for recency.

use std::collections::HashMap;
use std::hash::Hash;

use crate::list::Chain;
use crate::stats::Stats;

pub struct LruCache<K, V> {
    capacity: usize,
    index: HashMap<K, usize>,
    chain: Chain<K, V>,
    stats: Stats,
}

impl<K: Hash + Eq + Clone, V> LruCache<K, V> {
    /// A cache that holds at most `capacity` entries. Panics when `capacity` is zero.
    pub fn new(capacity: usize) -> Self {
        assert!(capacity > 0, "an LRU cache needs room for at least one entry");
        LruCache { capacity, index: HashMap::with_capacity(capacity), chain: Chain::new(), stats: Stats::default() }
    }

    pub fn len(&self) -> usize {
        self.chain.len()
    }

    pub fn is_empty(&self) -> bool {
        self.chain.is_empty()
    }

    pub fn capacity(&self) -> usize {
        self.capacity
    }

    pub fn stats(&self) -> Stats {
        self.stats
    }

    /// Looks a key up and makes its entry the most recently used.
    pub fn get(&mut self, key: &K) -> Option<&V> {
        let Some(&idx) = self.index.get(key) else {
            self.stats.misses += 1;
            return None;
        };
        self.stats.hits += 1;
        self.chain.move_to_front(idx);
        Some(self.chain.value(idx))
    }

    /// Looks a key up without changing the order or the statistics.
    pub fn peek(&self, key: &K) -> Option<&V> {
        self.index.get(key).map(|&idx| self.chain.value(idx))
    }

    /// Stores a value, making its entry the most recently used. Returns the entry that was evicted to make room, if any.
    pub fn put(&mut self, key: K, value: V) -> Option<(K, V)> {
        let evicted = if self.chain.len() >= self.capacity { self.evict() } else { None };
        if let Some(&idx) = self.index.get(&key) {
            *self.chain.value_mut(idx) = value;
            self.chain.move_to_front(idx);
            return evicted;
        }
        let idx = self.chain.push_front(key.clone(), value);
        self.index.insert(key, idx);
        evicted
    }

    fn evict(&mut self) -> Option<(K, V)> {
        let (key, value) = self.chain.pop_back()?;
        self.index.remove(&key);
        self.stats.evictions += 1;
        Some((key, value))
    }

    /// The keys from the most recently used to the least.
    pub fn keys(&self) -> impl Iterator<Item = &K> {
        self.chain.iter().map(|(key, _)| key)
    }
}
