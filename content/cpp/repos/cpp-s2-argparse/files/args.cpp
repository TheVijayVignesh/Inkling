#include "args.hpp"

#include <charconv>

const char* describe(ParseError error) {
    switch (error) {
        case ParseError::UnknownFlag: return "unknown flag";
        case ParseError::MissingValue: return "missing value";
        case ParseError::BadNumber: return "bad number";
    }
    return "unknown error";
}

std::expected<int, ParseError> parse_int(std::string_view text) {
    int value = 0;
    auto result = std::from_chars(text.data(), text.data() + text.size(), value);
    if (result.ec != std::errc()) {
        return std::unexpected(ParseError::BadNumber);
    }
    return value;
}

Option split_option(std::string_view arg) {
    const auto eq = arg.find('=');
    if (eq == std::string_view::npos) {
        return {arg, std::nullopt};
    }
    return {arg.substr(0, eq), arg.substr(eq + 1)};
}

std::expected<Options, Failure> parse_args(const std::vector<std::string>& args) {
    Options opts;
    bool inputs_only = false;
    for (std::size_t i = 0; i < args.size(); ++i) {
        const std::string_view arg = args[i];
        if (inputs_only || arg.empty() || arg[0] != '-') {
            opts.inputs.emplace_back(arg);
            continue;
        }
        if (arg == "--") {
            inputs_only = true;
            continue;
        }
        const Option option = split_option(arg);
        if (option.name == "-v" || option.name == "--verbose") {
            opts.verbose = true;
            continue;
        }
        if (option.name != "--output" && option.name != "--level") {
            return std::unexpected(Failure{ParseError::UnknownFlag, std::string(arg)});
        }
        std::string_view value;
        if (option.value) {
            value = *option.value;
        } else if (i + 1 < args.size()) {
            value = args[++i];
        } else {
            return std::unexpected(Failure{ParseError::MissingValue, std::string(arg)});
        }
        if (option.name == "--output") {
            opts.output = std::string(value);
        } else {
            auto level = parse_int(value);
            if (!level) {
                return std::unexpected(Failure{level.error(), std::string(arg)});
            }
            opts.level = *level;
        }
    }
    return opts;
}
