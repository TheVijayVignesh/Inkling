#include "ast.hpp"

#include <cmath>
#include <sstream>
#include <utility>

namespace {

class Number : public Node {
public:
    explicit Number(double value) : value_(value) {}
    Value eval(Environment&) const override { return value_; }
    std::string show() const override {
        std::ostringstream out;
        out << value_;
        return out.str();
    }

private:
    double value_;
};

class Variable : public Node {
public:
    Variable(std::string name, std::size_t pos) : name_(std::move(name)), pos_(pos) {}
    Value eval(Environment& env) const override {
        const std::optional<double> found = env.lookup(name_);
        if (!found) {
            return std::unexpected(Error{pos_, "undefined variable " + name_});
        }
        return *found;
    }
    std::string show() const override { return name_; }

private:
    std::string name_;
    std::size_t pos_;
};

class Negate : public Node {
public:
    explicit Negate(NodePtr operand) : operand_(std::move(operand)) {}
    Value eval(Environment& env) const override {
        Value v = operand_->eval(env);
        if (!v) {
            return v;
        }
        return -*v;
    }
    std::string show() const override { return "(neg " + operand_->show() + ")"; }

private:
    NodePtr operand_;
};

class Binary : public Node {
public:
    Binary(char op, NodePtr lhs, NodePtr rhs, std::size_t pos)
        : op_(op), lhs_(std::move(lhs)), rhs_(std::move(rhs)), pos_(pos) {}

    Value eval(Environment& env) const override {
        Value a = lhs_->eval(env);
        if (!a) {
            return a;
        }
        Value b = rhs_->eval(env);
        if (!b) {
            return b;
        }
        switch (op_) {
            case '+': return *a + *b;
            case '-': return *a - *b;
            case '*': return *a * *b;
            case '/':
                if (*b == 0.0) {
                    return std::unexpected(Error{pos_, "division by zero"});
                }
                return *a / *b;
            default: return std::pow(*a, *b);
        }
    }
    std::string show() const override { return std::string("(") + op_ + " " + lhs_->show() + " " + rhs_->show() + ")"; }

private:
    char op_;
    NodePtr lhs_;
    NodePtr rhs_;
    std::size_t pos_;
};

class Let : public Node {
public:
    Let(std::string name, NodePtr value, NodePtr body)
        : name_(std::move(name)), value_(std::move(value)), body_(std::move(body)) {}

    Value eval(Environment& env) const override {
        Value v = value_->eval(env);
        if (!v) {
            return v;
        }
        Environment::ScopedBinding binding(env, name_, *v);
        return body_->eval(env);
    }
    std::string show() const override { return "(let " + name_ + " " + value_->show() + " " + body_->show() + ")"; }

private:
    std::string name_;
    NodePtr value_;
    NodePtr body_;
};

}  // namespace

NodePtr make_number(double value) { return std::make_unique<Number>(value); }
NodePtr make_variable(std::string name, std::size_t pos) { return std::make_unique<Variable>(std::move(name), pos); }
NodePtr make_negate(NodePtr operand) { return std::make_unique<Negate>(std::move(operand)); }
NodePtr make_binary(char op, NodePtr lhs, NodePtr rhs, std::size_t pos) {
    return std::make_unique<Binary>(op, std::move(lhs), std::move(rhs), pos);
}
NodePtr make_let(std::string name, NodePtr value, NodePtr body) {
    return std::make_unique<Let>(std::move(name), std::move(value), std::move(body));
}
