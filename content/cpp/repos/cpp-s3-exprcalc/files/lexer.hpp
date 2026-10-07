#pragma once
#include <cstddef>
#include <expected>
#include <string>
#include <string_view>
#include <vector>

// Every stage reports problems with this type: where in the source, and what went wrong.
struct Error {
    std::size_t pos;
    std::string message;
};

enum class TokenKind { Number, Ident, Plus, Minus, Star, Slash, Caret, LParen, RParen, Equals, KwLet, KwIn, End };

struct Token {
    TokenKind kind;
    std::string text;
    double number = 0.0;
    std::size_t pos = 0;
};

const char* kind_name(TokenKind kind);

// Splits source text into tokens; the last token is always End.
std::expected<std::vector<Token>, Error> lex(std::string_view source);
