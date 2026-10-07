#include "report.hpp"

namespace ini {

std::string format_issue(const Issue& issue) {
    return "line " + std::to_string(issue.line) + ": " + issue.message;
}

std::string summarize(const Document& doc) {
    std::string out;
    for (const auto& [name, section] : doc.sections) {
        if (name.empty() && section.empty()) {
            continue;
        }
        out += "[" + name + "] " + std::to_string(section.size()) + (section.size() == 1 ? " key\n" : " keys\n");
    }
    return out;
}

}  // namespace ini
