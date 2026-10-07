#include "stats.hpp"

std::string describe(const Stats& stats) {
    return "hits " + std::to_string(stats.hits) + " misses " + std::to_string(stats.misses) + " evictions " +
           std::to_string(stats.evictions);
}
