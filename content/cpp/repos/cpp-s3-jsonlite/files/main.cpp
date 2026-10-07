#include <iostream>
#include <string>

#include "json.hpp"

using jsonlite::Json;

int main() {
    const std::string text = R"({"name": "lite", "tags": ["a", "b\n"], "size": 3.5, "ok": true, "none": null})";
    auto parsed = Json::parse(text);
    if (!parsed) {
        std::cout << "unexpected failure\n";
        return 1;
    }
    const Json& doc = *parsed;
    std::cout << doc.dump() << "\n";
    std::cout << "name=" << doc["name"].as_string() << " tags=" << doc["tags"].items().size()
              << " missing=" << doc["nope"].dump() << "\n";

    const Json copy = doc;
    std::cout << "shared " << (&copy.fields() == &doc.fields()) << " equal " << (copy == doc) << "\n";

    for (const char* bad : {"[1, 2,]", "{\"a\" 1}", "tru", "\"open"}) {
        auto result = Json::parse(bad);
        if (!result) {
            std::cout << "error at " << result.error().offset << ": " << result.error().message << "\n";
        }
    }
    return 0;
}
