#pragma once
#include <expected>
#include <vector>

#include "ast.hpp"
#include "lexer.hpp"

// expression := "let" NAME "=" expression "in" expression | sum
// sum        := term (("+" | "-") term)*
// term       := unary (("*" | "/") unary)*
// unary      := "-" unary | power
// power      := atom ["^" unary]
// atom       := NUMBER | NAME | "(" expression ")"
std::expected<NodePtr, Error> parse(const std::vector<Token>& tokens);
