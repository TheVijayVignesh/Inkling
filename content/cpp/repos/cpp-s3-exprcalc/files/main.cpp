#include <iostream>
#include <string>

#include "ast.hpp"
#include "env.hpp"
#include "lexer.hpp"
#include "parser.hpp"

static void calculate(const std::string& source) {
    std::cout << source << " => ";
    auto tokens = lex(source);
    if (!tokens) {
        std::cout << "error at " << tokens.error().pos << ": " << tokens.error().message << "\n";
        return;
    }
    auto tree = parse(*tokens);
    if (!tree) {
        std::cout << "error at " << tree.error().pos << ": " << tree.error().message << "\n";
        return;
    }
    Environment env;
    const std::string shape = (*tree)->show();
    const Value value = (*tree)->eval(env);
    if (!value) {
        std::cout << shape << " error at " << value.error().pos << ": " << value.error().message << "\n";
        return;
    }
    std::cout << shape << " = " << *value << "\n";
}

int main() {
    for (const char* source : {"1 + 2 * 3", "-2 ^ 2", "2 ^ 3 ^ 2", "let x = 4 in x * x - 1", "let x = 1 in (let x = 2 in x) + x",
                               "10 / (5 - 5)", "1 + ", "3 $ 4", "y + 1"}) {
        calculate(source);
    }
    return 0;
}
