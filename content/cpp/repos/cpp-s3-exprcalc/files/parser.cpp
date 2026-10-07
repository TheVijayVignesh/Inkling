#include "parser.hpp"

#include <utility>

namespace {

using Parsed = std::expected<NodePtr, Error>;

class Parser {
public:
    explicit Parser(const std::vector<Token>& tokens) : tokens_(tokens) {}

    Parsed run() {
        Parsed tree = expression();
        if (!tree) {
            return tree;
        }
        if (peek().kind != TokenKind::End) {
            return fail(std::string("unexpected ") + kind_name(peek().kind));
        }
        return tree;
    }

private:
    const Token& peek() const { return tokens_[pos_]; }
    const Token& advance() { return tokens_[pos_++]; }

    std::unexpected<Error> fail(std::string message) const { return std::unexpected(Error{peek().pos, std::move(message)}); }

    std::expected<const Token*, Error> expect(TokenKind kind) {
        if (peek().kind != kind) {
            return fail(std::string("expected ") + kind_name(kind) + ", found " + kind_name(peek().kind));
        }
        return &advance();
    }

    Parsed expression() {
        if (peek().kind != TokenKind::KwLet) {
            return sum();
        }
        advance();
        auto name = expect(TokenKind::Ident);
        if (!name) {
            return std::unexpected(name.error());
        }
        if (auto eq = expect(TokenKind::Equals); !eq) {
            return std::unexpected(eq.error());
        }
        Parsed value = expression();
        if (!value) {
            return value;
        }
        if (auto in = expect(TokenKind::KwIn); !in) {
            return std::unexpected(in.error());
        }
        Parsed body = expression();
        if (!body) {
            return body;
        }
        return make_let((*name)->text, std::move(*value), std::move(*body));
    }

    Parsed sum() {
        Parsed lhs = term();
        while (lhs && (peek().kind == TokenKind::Plus || peek().kind == TokenKind::Minus)) {
            const Token& op = advance();
            Parsed rhs = term();
            if (!rhs) {
                return rhs;
            }
            lhs = make_binary(op.text[0], std::move(*lhs), std::move(*rhs), op.pos);
        }
        return lhs;
    }

    Parsed term() {
        Parsed lhs = unary();
        while (lhs && (peek().kind == TokenKind::Star || peek().kind == TokenKind::Slash)) {
            const Token& op = advance();
            Parsed rhs = unary();
            if (!rhs) {
                return rhs;
            }
            lhs = make_binary(op.text[0], std::move(*lhs), std::move(*rhs), op.pos);
        }
        return lhs;
    }

    Parsed unary() {
        if (peek().kind == TokenKind::Minus) {
            advance();
            Parsed operand = unary();
            if (!operand) {
                return operand;
            }
            return make_negate(std::move(*operand));
        }
        return power();
    }

    Parsed power() {
        Parsed base = atom();
        if (!base || peek().kind != TokenKind::Caret) {
            return base;
        }
        const Token& op = advance();
        Parsed exponent = unary();
        if (!exponent) {
            return exponent;
        }
        return make_binary('^', std::move(*base), std::move(*exponent), op.pos);
    }

    Parsed atom() {
        const Token& token = peek();
        if (token.kind == TokenKind::Number) {
            advance();
            return make_number(token.number);
        }
        if (token.kind == TokenKind::Ident) {
            advance();
            return make_variable(token.text, token.pos);
        }
        if (token.kind == TokenKind::LParen) {
            advance();
            Parsed inner = expression();
            if (!inner) {
                return inner;
            }
            if (auto close = expect(TokenKind::RParen); !close) {
                return std::unexpected(close.error());
            }
            return inner;
        }
        return fail(std::string("expected a value, found ") + kind_name(token.kind));
    }

    const std::vector<Token>& tokens_;
    std::size_t pos_ = 0;
};

}  // namespace

std::expected<NodePtr, Error> parse(const std::vector<Token>& tokens) {
    return Parser(tokens).run();
}
