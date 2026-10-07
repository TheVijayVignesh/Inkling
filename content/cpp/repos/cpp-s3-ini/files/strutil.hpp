#pragma once
#include <string>
#include <string_view>

namespace strutil {

// A view of `text` without leading and trailing whitespace. The result points into `text`.
std::string_view trim(std::string_view text);

// A lower-case copy.
std::string to_lower(std::string_view text);

// True when `text` starts with `prefix`.
bool starts_with(std::string_view text, std::string_view prefix);

}  // namespace strutil
