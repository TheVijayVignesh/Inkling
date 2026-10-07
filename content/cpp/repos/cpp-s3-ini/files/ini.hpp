#pragma once
#include <cstddef>
#include <map>
#include <string>
#include <string_view>
#include <vector>

namespace ini {

enum class LineKind { Blank, Comment, Section, Pair, Invalid };

// One classified line. `name` and `value` are views into the text that was classified.
// For Invalid lines, `value` holds the reason.
struct Line {
    LineKind kind = LineKind::Blank;
    std::string_view name;
    std::string_view value;
};

struct Issue {
    std::size_t line;  // 1-based
    std::string message;
};

struct Document {
    using Section = std::map<std::string, std::string>;

    std::map<std::string, Section> sections;  // keys before any [section] live under ""
    std::vector<Issue> issues;

    const std::string* find(const std::string& section, const std::string& key) const;
    std::string get(const std::string& section, const std::string& key, const std::string& fallback) const;
    std::size_t key_count() const;
};

Line classify(std::string_view raw);
Document parse(std::string_view text);

}  // namespace ini
