//! A doubly linked list stored in a `Vec`: links are indexes, and freed slots are reused.
//!
//! The front is the most recently used end, the back the least recently used. An index returned by `push_front` stays valid
//! until that entry is removed, however the entries are reordered.

pub type Link = Option<usize>;

#[derive(Debug)]
struct Node<K, V> {
    key: K,
    value: V,
    prev: Link,
    next: Link,
}

#[derive(Debug)]
pub struct Chain<K, V> {
    slots: Vec<Option<Node<K, V>>>,
    free: Vec<usize>,
    head: Link,
    tail: Link,
    len: usize,
}

impl<K, V> Default for Chain<K, V> {
    fn default() -> Self {
        Chain::new()
    }
}

impl<K, V> Chain<K, V> {
    pub fn new() -> Self {
        Chain { slots: Vec::new(), free: Vec::new(), head: None, tail: None, len: 0 }
    }

    pub fn len(&self) -> usize {
        self.len
    }

    pub fn is_empty(&self) -> bool {
        self.len == 0
    }

    fn node(&self, idx: usize) -> &Node<K, V> {
        self.slots[idx].as_ref().expect("link to a live node")
    }

    fn node_mut(&mut self, idx: usize) -> &mut Node<K, V> {
        self.slots[idx].as_mut().expect("link to a live node")
    }

    pub fn value(&self, idx: usize) -> &V {
        &self.node(idx).value
    }

    pub fn value_mut(&mut self, idx: usize) -> &mut V {
        &mut self.node_mut(idx).value
    }

    /// Adds a new entry at the front and returns the index of its slot.
    pub fn push_front(&mut self, key: K, value: V) -> usize {
        let node = Node { key, value, prev: None, next: None };
        let idx = match self.free.pop() {
            Some(idx) => {
                self.slots[idx] = Some(node);
                idx
            }
            None => {
                self.slots.push(Some(node));
                self.slots.len() - 1
            }
        };
        self.attach_front(idx);
        self.len += 1;
        idx
    }

    /// Makes the entry at `idx` the front of the chain.
    pub fn move_to_front(&mut self, idx: usize) {
        if self.head != Some(idx) {
            self.detach(idx);
            self.attach_front(idx);
        }
    }

    /// Takes the entry at `idx` out of the chain and frees its slot.
    pub fn remove(&mut self, idx: usize) -> (K, V) {
        self.detach(idx);
        let node = self.slots[idx].take().expect("link to a live node");
        self.free.push(idx);
        self.len -= 1;
        (node.key, node.value)
    }

    /// Removes the entry at the back, the one used longest ago.
    pub fn pop_back(&mut self) -> Option<(K, V)> {
        let idx = self.tail?;
        Some(self.remove(idx))
    }

    /// Unlinks a node from its neighbours and from `head` / `tail`; its own links are left as they were.
    fn detach(&mut self, idx: usize) {
        let (prev, next) = {
            let node = self.node(idx);
            (node.prev, node.next)
        };
        match prev {
            Some(p) => self.node_mut(p).next = next,
            None => self.head = next,
        }
        match next {
            Some(n) => self.node_mut(n).prev = prev,
            None => self.tail = next,
        }
    }

    fn attach_front(&mut self, idx: usize) {
        let old_head = self.head;
        let node = self.node_mut(idx);
        node.prev = None;
        node.next = old_head;
        match old_head {
            Some(h) => self.node_mut(h).prev = Some(idx),
            None => self.tail = Some(idx),
        }
        self.head = Some(idx);
    }

    /// The entries from the front (most recent) to the back.
    pub fn iter(&self) -> Iter<'_, K, V> {
        Iter { chain: self, next: self.head }
    }
}

pub struct Iter<'a, K, V> {
    chain: &'a Chain<K, V>,
    next: Link,
}

impl<'a, K, V> Iterator for Iter<'a, K, V> {
    type Item = (&'a K, &'a V);

    fn next(&mut self) -> Option<Self::Item> {
        let node = self.chain.node(self.next?);
        self.next = node.next;
        Some((&node.key, &node.value))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn keys(chain: &Chain<&'static str, i32>) -> Vec<&'static str> {
        chain.iter().map(|(k, _)| *k).collect()
    }

    #[test]
    fn push_front_orders_newest_first() {
        let mut chain = Chain::new();
        chain.push_front("a", 1);
        chain.push_front("b", 2);
        chain.push_front("c", 3);
        assert_eq!(keys(&chain), ["c", "b", "a"]);
        assert_eq!(chain.len(), 3);
    }

    #[test]
    fn move_to_front_reorders_and_keeps_indexes() {
        let mut chain = Chain::new();
        let a = chain.push_front("a", 1);
        chain.push_front("b", 2);
        chain.move_to_front(a);
        assert_eq!(keys(&chain), ["a", "b"]);
        assert_eq!(*chain.value(a), 1);
    }

    #[test]
    fn pop_back_takes_the_oldest_and_slots_are_reused() {
        let mut chain = Chain::new();
        chain.push_front("a", 1);
        chain.push_front("b", 2);
        assert_eq!(chain.pop_back(), Some(("a", 1)));
        let c = chain.push_front("c", 3);
        assert_eq!(c, 0);
        assert_eq!(keys(&chain), ["c", "b"]);
    }
}
