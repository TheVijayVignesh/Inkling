// Inkling driver (not part of inipp): parses a settings text that contains two
// typos, then prints the lines the parser reported as errors and what it kept.
#include <iostream>
#include <sstream>
#include <string>
#include "inipp/inipp.h"

int main() {
    const std::string text =
        "[server\n"
        "host=example.org\n"
        "=8080\n"
        "[client]\n"
        "name=demo\n"
        "retries 3\n";

    inipp::Ini<char> ini;
    std::istringstream input(text);
    ini.parse(input);

    std::cout << "errors reported: " << ini.errors.size() << "\n";
    for (const auto &line : ini.errors)
        std::cout << "  bad line: " << line << "\n";

    std::cout << "kept:\n";
    for (const auto &section : ini.sections) {
        std::cout << "  [" << section.first << "]\n";
        for (const auto &entry : section.second)
            std::cout << "    '" << entry.first << "' = '" << entry.second << "'\n";
    }
    return 0;
}
