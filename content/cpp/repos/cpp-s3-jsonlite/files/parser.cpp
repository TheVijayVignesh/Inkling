#include "parser.hpp"

#include <cctype>
#include <cstdlib>
#include <utility>

namespace jsonlite {
namespace {

constexpr int kMaxDepth = 64;

int hex_value(char c) {
    if (c >= '0' && c <= '9') {
        return c - '0';
    }
    if (c >= 'a' && c <= 'f') {
        return c - 'a' + 10;
    }
    if (c >= 'A' && c <= 'F') {
        return c - 'A' + 10;
    }
    return -1;
}

void append_utf8(std::string& out, unsigned code) {
    if (code < 0x80) {
        out += static_cast<char>(code);
    } else if (code < 0x800) {
        out += static_cast<char>(0xC0 | (code >> 6));
        out += static_cast<char>(0x80 | (code & 0x3F));
    } else {
        out += static_cast<char>(0xE0 | (code >> 12));
        out += static_cast<char>(0x80 | ((code >> 6) & 0x3F));
        out += static_cast<char>(0x80 | (code & 0x3F));
    }
}

}  // namespace

std::unexpected<ParseError> Parser::fail(std::string message) const {
    return std::unexpected(ParseError{pos_, std::move(message)});
}

void Parser::skip_space() {
    while (!at_end() && (peek() == ' ' || peek() == '\n' || peek() == '\t' || peek() == '\r')) {
        ++pos_;
    }
}

std::expected<Json, ParseError> Parser::parse_document() {
    skip_space();
    Result value = parse_value(0);
    if (!value) {
        return value;
    }
    skip_space();
    if (pos_ > text_.size()) {
        return fail("unexpected trailing characters");
    }
    return value;
}

Parser::Result Parser::parse_value(int depth) {
    if (depth > kMaxDepth) {
        return fail("nesting too deep");
    }
    skip_space();
    if (at_end()) {
        return fail("unexpected end of input");
    }
    const char c = peek();
    if (c == '[') {
        return parse_array(depth);
    }
    if (c == '{') {
        return parse_object(depth);
    }
    if (c == '"') {
        auto text = parse_string();
        if (!text) {
            return std::unexpected(text.error());
        }
        return Json(std::move(*text));
    }
    if (c == 't') {
        return parse_literal("true", Json(true));
    }
    if (c == 'f') {
        return parse_literal("false", Json(false));
    }
    if (c == 'n') {
        return parse_literal("null", Json(nullptr));
    }
    if (c == '-' || std::isdigit(static_cast<unsigned char>(c)) != 0) {
        return parse_number();
    }
    return fail("unexpected character");
}

Parser::Result Parser::parse_literal(std::string_view word, const Json& value) {
    if (text_.substr(pos_, word.size()) != word) {
        return fail("invalid literal");
    }
    pos_ += word.size();
    return value;
}

Parser::Result Parser::parse_number() {
    const std::size_t start = pos_;
    if (peek() == '-') {
        ++pos_;
    }
    if (!std::isdigit(static_cast<unsigned char>(peek()))) {
        return fail("expected a digit");
    }
    if (peek() == '0') {
        ++pos_;
    } else {
        while (std::isdigit(static_cast<unsigned char>(peek()))) {
            ++pos_;
        }
    }
    if (peek() == '.') {
        ++pos_;
        if (!std::isdigit(static_cast<unsigned char>(peek()))) {
            return fail("expected a digit after the decimal point");
        }
        while (std::isdigit(static_cast<unsigned char>(peek()))) {
            ++pos_;
        }
    }
    if (peek() == 'e' || peek() == 'E') {
        ++pos_;
        if (peek() == '+' || peek() == '-') {
            ++pos_;
        }
        if (!std::isdigit(static_cast<unsigned char>(peek()))) {
            return fail("expected a digit in the exponent");
        }
        while (std::isdigit(static_cast<unsigned char>(peek()))) {
            ++pos_;
        }
    }
    const std::string digits(text_.substr(start, pos_ - start));
    return Json(std::strtod(digits.c_str(), nullptr));
}

std::expected<std::string, ParseError> Parser::parse_string() {
    ++pos_;  // the opening quote
    std::string out;
    while (!at_end()) {
        const char c = text_[pos_++];
        if (c == '"') {
            return out;
        }
        if (c != '\\') {
            out += c;
            continue;
        }
        if (at_end()) {
            break;
        }
        const char escape = text_[pos_++];
        switch (escape) {
            case '"': out += '"'; break;
            case '\\': out += '\\'; break;
            case '/': out += '/'; break;
            case 'n': out += '\n'; break;
            case 't': out += '\t'; break;
            case 'r': out += '\r'; break;
            case 'b': out += '\b'; break;
            case 'f': out += '\f'; break;
            case 'u': {
                unsigned code = 0;
                for (int i = 0; i < 4; ++i) {
                    const int digit = at_end() ? -1 : hex_value(text_[pos_]);
                    if (digit < 0) {
                        return fail("invalid \\u escape");
                    }
                    code = code * 16 + static_cast<unsigned>(digit);
                    ++pos_;
                }
                append_utf8(out, code);
                break;
            }
            default:
                --pos_;
                return fail("invalid escape");
        }
    }
    return fail("unterminated string");
}

Parser::Result Parser::parse_array(int depth) {
    ++pos_;  // '['
    Json::Array items;
    skip_space();
    if (peek() == ']') {
        ++pos_;
        return Json(std::move(items));
    }
    while (true) {
        Result item = parse_value(depth + 1);
        if (!item) {
            return item;
        }
        items.push_back(std::move(*item));
        skip_space();
        if (peek() == ',') {
            ++pos_;
            continue;
        }
        if (peek() == ']') {
            ++pos_;
            return Json(std::move(items));
        }
        return fail("expected ',' or ']'");
    }
}

Parser::Result Parser::parse_object(int depth) {
    ++pos_;  // '{'
    Json::Object fields;
    skip_space();
    if (peek() == '}') {
        ++pos_;
        return Json(std::move(fields));
    }
    while (true) {
        skip_space();
        if (peek() != '"') {
            return fail("expected a string key");
        }
        auto key = parse_string();
        if (!key) {
            return std::unexpected(key.error());
        }
        skip_space();
        if (peek() != ':') {
            return fail("expected ':'");
        }
        ++pos_;
        Result value = parse_value(depth + 1);
        if (!value) {
            return value;
        }
        fields.insert_or_assign(std::move(*key), std::move(*value));
        skip_space();
        if (peek() == ',') {
            ++pos_;
            continue;
        }
        if (peek() == '}') {
            ++pos_;
            return Json(std::move(fields));
        }
        return fail("expected ',' or '}'");
    }
}

std::expected<Json, ParseError> Json::parse(std::string_view text) {
    Parser parser(text);
    return parser.parse_document();
}

}  // namespace jsonlite
