#pragma once
#include <string>

#include "ini.hpp"

namespace ini {

// "line 3: missing '='"
std::string format_issue(const Issue& issue);

// One line per section, in sorted order: "[server] 2 keys".
std::string summarize(const Document& doc);

}  // namespace ini
