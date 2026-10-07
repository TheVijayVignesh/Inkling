#pragma once
#include <cstddef>
#include <expected>
#include <memory>
#include <string>

#include "env.hpp"
#include "lexer.hpp"

using Value = std::expected<double, Error>;

// A node of the expression tree. Each node evaluates itself and can print itself as a prefix form.
class Node {
public:
    virtual ~Node() = default;
    virtual Value eval(Environment& env) const = 0;
    virtual std::string show() const = 0;
};

using NodePtr = std::unique_ptr<Node>;

NodePtr make_number(double value);
NodePtr make_variable(std::string name, std::size_t pos);
NodePtr make_negate(NodePtr operand);
NodePtr make_binary(char op, NodePtr lhs, NodePtr rhs, std::size_t pos);
NodePtr make_let(std::string name, NodePtr value, NodePtr body);
