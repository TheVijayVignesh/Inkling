#include <iostream>
#include <string>

#include "ini.hpp"
#include "report.hpp"

int main() {
    const std::string text =
        "; server settings\n"
        "name = demo\n"
        "[Server]\n"
        "host = localhost\n"
        "port = 8080\n"
        "\n"
        "[client\n"
        "timeout = 30\n"
        "=orphan\n"
        "retries 3\n"
        "[]\n";
    const ini::Document doc = ini::parse(text);

    std::cout << ini::summarize(doc);
    std::cout << "port " << doc.get("server", "port", "none") << "\n";
    std::cout << "timeout " << doc.get("client", "timeout", "none") << "\n";
    std::cout << "keys " << doc.key_count() << "\n";
    for (const ini::Issue& issue : doc.issues) {
        std::cout << ini::format_issue(issue) << "\n";
    }
    return 0;
}
