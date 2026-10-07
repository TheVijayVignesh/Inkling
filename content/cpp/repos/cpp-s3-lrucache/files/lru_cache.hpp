#pragma once
#include <cstddef>
#include <list>
#include <unordered_map>
#include <utility>
#include <vector>

#include "stats.hpp"

// A least-recently-used cache. `order_` holds the entries, most recently used first; `index_` finds an
// entry's position in the list by key. A pinned entry is never evicted while a Pin for it exists.
template <typename K, typename V>
class LruCache {
    struct Entry {
        K key;
        V value;
        int pins = 0;
    };
    using List = std::list<Entry>;

public:
    explicit LruCache(std::size_t capacity) : capacity_(capacity) {}

    // `index_` stores iterators into this object's own list, so a copy would point into the original.
    LruCache(const LruCache&) = delete;
    LruCache& operator=(const LruCache&) = delete;

    // Keeps one entry pinned for as long as the Pin object lives. Moving a Pin hands the claim over.
    class Pin {
    public:
        Pin() = default;
        Pin(LruCache* cache, typename List::iterator entry) : cache_(cache), entry_(entry) { ++entry_->pins; }
        Pin(const Pin&) = delete;
        Pin& operator=(const Pin&) = delete;
        Pin(Pin&& other) noexcept : cache_(other.cache_), entry_(other.entry_) { other.cache_ = nullptr; }
        Pin& operator=(Pin&& other) noexcept {
            if (this != &other) {
                release();
                cache_ = other.cache_;
                entry_ = other.entry_;
                other.cache_ = nullptr;
            }
            return *this;
        }
        ~Pin() { release(); }

    private:
        void release() {
            if (cache_ != nullptr) {
                --entry_->pins;
                cache_ = nullptr;
            }
        }

        LruCache* cache_ = nullptr;
        typename List::iterator entry_{};
    };

    // The value for `key`, or nullptr. A hit makes the entry the most recently used.
    const V* get(const K& key) {
        const auto found = index_.find(key);
        if (found == index_.end()) {
            ++stats_.misses;
            return nullptr;
        }
        ++stats_.hits;
        order_.splice(order_.begin(), order_, found->second);
        return &found->second->value;
    }

    // Stores `value` under `key` and makes the entry the most recently used. An existing key is overwritten.
    void put(const K& key, V value) {
        const auto found = index_.find(key);
        if (found != index_.end()) {
            found->second->value = std::move(value);
            return;
        }
        order_.push_front(Entry{key, std::move(value), 0});
        index_.emplace(key, order_.begin());
        ++stats_.inserts;
        while (order_.size() > capacity_ && evict_one()) {
        }
    }

    // Pins an existing entry. An unknown key gives an empty Pin.
    Pin pin(const K& key) {
        const auto found = index_.find(key);
        if (found == index_.end()) {
            return Pin();
        }
        return Pin(this, found->second);
    }

    bool contains(const K& key) const { return index_.find(key) != index_.end(); }

    int pin_count(const K& key) const {
        const auto found = index_.find(key);
        return found == index_.end() ? 0 : found->second->pins;
    }

    std::vector<K> keys_by_recency() const {
        std::vector<K> keys;
        for (const Entry& entry : order_) {
            keys.push_back(entry.key);
        }
        return keys;
    }

    std::size_t size() const { return order_.size(); }
    std::size_t capacity() const { return capacity_; }
    const Stats& stats() const { return stats_; }

private:
    // Removes the least recently used entry that is not pinned. Returns false when every entry is pinned.
    bool evict_one() {
        for (auto it = order_.end(); it != order_.begin();) {
            --it;
            if (it->pins == 0) {
                index_.erase(it->key);
                order_.erase(it);
                ++stats_.evictions;
                return true;
            }
        }
        return false;
    }

    std::size_t capacity_;
    List order_;
    std::unordered_map<K, typename List::iterator> index_;
    Stats stats_;
};
