#pragma once
#include <cstddef>
#include <expected>
#include <string>
#include <string_view>

#include "json.hpp"

namespace jsonlite {

// A recursive-descent parser over a borrowed text. The text must outlive the parser.
class Parser {
public:
    explicit Parser(std::string_view text) : text_(text) {}

    std::expected<Json, ParseError> parse_document();

private:
    using Result = std::expected<Json, ParseError>;

    Result parse_value(int depth);
    Result parse_array(int depth);
    Result parse_object(int depth);
    Result parse_number();
    Result parse_literal(std::string_view word, const Json& value);
    std::expected<std::string, ParseError> parse_string();

    void skip_space();
    bool at_end() const { return pos_ >= text_.size(); }
    char peek() const { return at_end() ? '\0' : text_[pos_]; }
    std::unexpected<ParseError> fail(std::string message) const;

    std::string_view text_;
    std::size_t pos_ = 0;
};

}  // namespace jsonlite
