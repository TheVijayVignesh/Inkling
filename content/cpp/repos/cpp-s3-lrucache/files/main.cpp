#include <iostream>
#include <string>

#include "lru_cache.hpp"

static void show(const char* label, const LruCache<std::string, int>& cache) {
    std::cout << label;
    for (const std::string& key : cache.keys_by_recency()) {
        std::cout << " " << key;
    }
    std::cout << "\n";
}

int main() {
    LruCache<std::string, int> cache(3);
    cache.put("a", 1);
    cache.put("b", 2);
    cache.put("c", 3);
    if (const int* hit = cache.get("a")) {
        std::cout << "a=" << *hit << "\n";
    }
    cache.put("d", 4);
    show("order", cache);
    std::cout << "b cached " << cache.contains("b") << "\n";
    cache.get("b");

    {
        auto guard = cache.pin("c");
        cache.put("e", 5);
        show("pinned", cache);
        std::cout << "c pins " << cache.pin_count("c") << "\n";
    }
    cache.put("f", 6);
    show("after", cache);
    std::cout << describe(cache.stats()) << "\n";
    return 0;
}
