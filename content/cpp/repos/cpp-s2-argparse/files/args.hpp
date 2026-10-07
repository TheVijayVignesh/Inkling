#pragma once
#include <cstddef>
#include <expected>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

struct Options {
    std::string output = "a.out";
    int level = 1;
    bool verbose = false;
    std::vector<std::string> inputs;
};

enum class ParseError { UnknownFlag, MissingValue, BadNumber };

struct Failure {
    ParseError error;
    std::string arg;
};

// An argument split at the first '='. Both views point into the argument that was split.
struct Option {
    std::string_view name;
    std::optional<std::string_view> value;
};

const char* describe(ParseError error);
std::expected<int, ParseError> parse_int(std::string_view text);
Option split_option(std::string_view arg);
std::expected<Options, Failure> parse_args(const std::vector<std::string>& args);
