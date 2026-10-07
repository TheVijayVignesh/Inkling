#include "ini.hpp"

#include "strutil.hpp"

namespace ini {

const std::string* Document::find(const std::string& section, const std::string& key) const {
    const auto s = sections.find(section);
    if (s == sections.end()) {
        return nullptr;
    }
    const auto k = s->second.find(key);
    return k == s->second.end() ? nullptr : &k->second;
}

std::string Document::get(const std::string& section, const std::string& key, const std::string& fallback) const {
    const std::string* value = find(section, key);
    return value != nullptr ? *value : fallback;
}

std::size_t Document::key_count() const {
    std::size_t total = 0;
    for (const auto& [name, section] : sections) {
        total += section.size();
    }
    return total;
}

Line classify(std::string_view raw) {
    const std::string_view text = strutil::trim(raw);
    if (text.empty()) {
        return {LineKind::Blank, {}, {}};
    }
    if (text.front() == ';' || text.front() == '#') {
        return {LineKind::Comment, {}, text.substr(1)};
    }
    if (text.front() == '[') {
        const std::size_t close = text.find(']');
        if (close == std::string_view::npos) {
            return {LineKind::Invalid, text, "section is missing ']'"};
        }
        const std::string_view name = strutil::trim(text.substr(1, close - 1));
        if (name.empty()) {
            return {LineKind::Invalid, text, "section name is empty"};
        }
        return {LineKind::Section, name, {}};
    }
    const std::size_t eq = text.find('=');
    if (eq == std::string_view::npos) {
        return {LineKind::Invalid, text, "missing '='"};
    }
    const std::string_view key = strutil::trim(text.substr(0, eq));
    if (key.empty()) {
        return {LineKind::Invalid, text, "missing key before '='"};
    }
    return {LineKind::Pair, key, strutil::trim(text.substr(eq + 1))};
}

Document parse(std::string_view text) {
    Document doc;
    std::string current;
    doc.sections[current];
    std::size_t line_number = 0;
    std::size_t pos = 0;
    while (pos < text.size()) {
        std::size_t end = text.find('\n', pos);
        if (end == std::string_view::npos) {
            end = text.size() - 1;
        }
        ++line_number;
        const Line line = classify(text.substr(pos, end - pos));
        pos = end + 1;
        switch (line.kind) {
            case LineKind::Blank:
            case LineKind::Comment:
                break;
            case LineKind::Section:
                current = strutil::to_lower(line.name);
                doc.sections[current];
                break;
            case LineKind::Pair:
                doc.sections[current][strutil::to_lower(line.name)] = std::string(line.value);
                break;
            case LineKind::Invalid:
                doc.issues.push_back({line_number, std::string(line.value)});
                break;
        }
    }
    return doc;
}

}  // namespace ini
