// Inkling driver (not part of json11): validates small config documents against
// a "shape" before the program uses them, and prints the verdict for each.
#include <iostream>
#include <string>
#include "json11.hpp"

using namespace json11;

// The service requires a "proxy" key: either a string or an explicit null that
// means "no proxy, on purpose". A config that leaves the key out is invalid.
static void validate(const char *label, const char *text, const Json::shape &shape) {
    std::string parse_error;
    Json config = Json::parse(text, parse_error);
    std::string shape_error;
    bool ok = config.has_shape(shape, shape_error);
    std::cout << label << ": " << (ok ? "valid" : "invalid") << "\n";
}

int main() {
    const Json::shape no_proxy = {{"proxy", Json::NUL}};
    const Json::shape named_proxy = {{"proxy", Json::STRING}};

    validate("proxy off on purpose", "{\"proxy\": null, \"port\": 80}", no_proxy);
    validate("proxy key left out", "{\"port\": 80}", no_proxy);
    validate("proxy is a number", "{\"proxy\": 8080}", no_proxy);
    validate("proxy named", "{\"proxy\": \"gw.local\"}", named_proxy);
    validate("proxy key left out (named)", "{\"port\": 80}", named_proxy);
    return 0;
}
