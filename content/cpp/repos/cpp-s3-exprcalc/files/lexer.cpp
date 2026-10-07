#include "lexer.hpp"

#include <cctype>
#include <cstdlib>

const char* kind_name(TokenKind kind) {
    switch (kind) {
        case TokenKind::Number: return "number";
        case TokenKind::Ident: return "name";
        case TokenKind::Plus: return "'+'";
        case TokenKind::Minus: return "'-'";
        case TokenKind::Star: return "'*'";
        case TokenKind::Slash: return "'/'";
        case TokenKind::Caret: return "'^'";
        case TokenKind::LParen: return "'('";
        case TokenKind::RParen: return "')'";
        case TokenKind::Equals: return "'='";
        case TokenKind::KwLet: return "'let'";
        case TokenKind::KwIn: return "'in'";
        case TokenKind::End: return "end of input";
    }
    return "?";
}

std::expected<std::vector<Token>, Error> lex(std::string_view source) {
    std::vector<Token> tokens;
    std::size_t i = 0;
    while (i < source.size()) {
        const char c = source[i];
        if (std::isspace(static_cast<unsigned char>(c)) != 0) {
            ++i;
            continue;
        }
        const std::size_t start = i;
        if (std::isdigit(static_cast<unsigned char>(c)) != 0) {
            while (i < source.size() && (std::isdigit(static_cast<unsigned char>(source[i])) != 0 || source[i] == '.')) {
                ++i;
            }
            const std::string text(source.substr(start, i - start));
            tokens.push_back({TokenKind::Number, text, std::strtod(text.c_str(), nullptr), start});
            continue;
        }
        if (std::isalpha(static_cast<unsigned char>(c)) != 0) {
            while (i < source.size() && std::isalnum(static_cast<unsigned char>(source[i])) != 0) {
                ++i;
            }
            const std::string text(source.substr(start, i - start));
            TokenKind kind = TokenKind::Ident;
            if (text == "let") {
                kind = TokenKind::KwLet;
            } else if (text == "in") {
                kind = TokenKind::KwIn;
            }
            tokens.push_back({kind, text, 0.0, start});
            continue;
        }
        TokenKind kind = TokenKind::End;
        switch (c) {
            case '+': kind = TokenKind::Plus; break;
            case '-': kind = TokenKind::Minus; break;
            case '*': kind = TokenKind::Star; break;
            case '/': kind = TokenKind::Slash; break;
            case '^': kind = TokenKind::Caret; break;
            case '(': kind = TokenKind::LParen; break;
            case ')': kind = TokenKind::RParen; break;
            case '=': kind = TokenKind::Equals; break;
            default:
                return std::unexpected(Error{start, std::string("unexpected character '") + c + "'"});
        }
        tokens.push_back({kind, std::string(1, c), 0.0, start});
        ++i;
    }
    tokens.push_back({TokenKind::End, "", 0.0, source.size()});
    return tokens;
}
