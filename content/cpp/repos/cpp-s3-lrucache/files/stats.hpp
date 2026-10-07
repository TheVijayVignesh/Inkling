#pragma once
#include <cstddef>
#include <string>

struct Stats {
    std::size_t hits = 0;
    std::size_t misses = 0;
    std::size_t inserts = 0;
    std::size_t evictions = 0;
};

// "hits 1 misses 1 evictions 3"
std::string describe(const Stats& stats);
