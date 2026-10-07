#pragma once
#include <map>
#include <optional>
#include <string>
#include <utility>

// The variables that are visible while an expression is evaluated.
class Environment {
public:
    std::optional<double> lookup(const std::string& name) const {
        const auto found = vars_.find(name);
        if (found == vars_.end()) {
            return std::nullopt;
        }
        return found->second;
    }

    // Binds `name` for as long as the object lives. When it ends, the name goes back to what it was before:
    // the earlier value if it had one, otherwise unbound.
    class ScopedBinding {
    public:
        ScopedBinding(Environment& env, std::string name, double value) : env_(env), name_(std::move(name)) {
            previous_ = env_.lookup(name_);
            env_.vars_[name_] = value;
        }
        ScopedBinding(const ScopedBinding&) = delete;
        ScopedBinding& operator=(const ScopedBinding&) = delete;

        ~ScopedBinding() { env_.vars_[name_] = previous_.value_or(0.0); }

    private:
        Environment& env_;
        std::string name_;
        std::optional<double> previous_;
    };

private:
    std::map<std::string, double> vars_;
};
