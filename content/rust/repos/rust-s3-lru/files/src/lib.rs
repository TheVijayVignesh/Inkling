//! lru: a least-recently-used cache.
//!
//! `cache::LruCache` finds an entry through a `HashMap<K, usize>` and keeps the recency order in a `list::Chain`, a linked list whose
//! links are indexes into a `Vec`. `script` runs small text scripts against a cache of strings.

pub mod cache;
pub mod list;
pub mod script;
pub mod stats;

pub use cache::LruCache;
pub use stats::Stats;
