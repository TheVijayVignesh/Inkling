#pragma once
#include <cstddef>
#include <string>
#include <string_view>
#include <vector>

struct Count {
    std::string word;
    int count;
};

// Splits text into words (letters and apostrophes). The views point into `text`.
std::vector<std::string_view> split_words(std::string_view text);

// A lower-case copy of the word.
std::string lower(std::string_view word);

// The n most frequent words, most frequent first; ties are in alphabetical order.
std::vector<Count> top_words(std::string_view text, std::size_t n);
