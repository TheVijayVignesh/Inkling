#include "words.hpp"

#include <algorithm>
#include <cctype>
#include <map>

static bool is_word_char(char c) {
    return std::isalpha(static_cast<unsigned char>(c)) != 0 || c == '\'';
}

std::vector<std::string_view> split_words(std::string_view text) {
    std::vector<std::string_view> words;
    std::size_t i = 0;
    while (i < text.size()) {
        while (i < text.size() && !is_word_char(text[i])) {
            ++i;
        }
        const std::size_t start = i;
        while (i < text.size() && is_word_char(text[i])) {
            ++i;
        }
        if (i > start) {
            words.push_back(text.substr(start, i - start));
        }
    }
    return words;
}

std::string lower(std::string_view word) {
    std::string out(word);
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return out;
}

std::vector<Count> top_words(std::string_view text, std::size_t n) {
    std::map<std::string, int> counts;
    for (std::string_view word : split_words(text)) {
        ++counts[lower(word)];
    }
    std::vector<Count> all;
    for (const auto& [word, count] : counts) {
        all.push_back({word, count});
    }
    std::stable_sort(all.begin(), all.end(), [](const Count& a, const Count& b) {
        return a.count > b.count;
    });
    all.resize(n);
    return all;
}
