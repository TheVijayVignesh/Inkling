#include <iostream>

#include "args.hpp"

static void report(const std::vector<std::string>& args) {
    auto parsed = parse_args(args);
    if (!parsed) {
        const char* what = describe(parsed.error().error);
        std::cout << "error: " << what << ": " << parsed.error().arg << "\n";
        return;
    }
    const Options& opts = *parsed;
    std::cout << "output=" << opts.output << " level=" << opts.level
              << " verbose=" << (opts.verbose ? "yes" : "no") << " inputs=";
    for (std::size_t i = 0; i < opts.inputs.size(); ++i) {
        std::cout << (i == 0 ? "" : ",") << opts.inputs[i];
    }
    std::cout << "\n";
}

int main() {
    report({"-v", "--output=report.txt", "a.txt", "b.txt"});
    report({"--level", "3", "--", "-v"});
    report({"--level=abc"});
    report({"--depth=2"});
    report({"--output"});
    return 0;
}
