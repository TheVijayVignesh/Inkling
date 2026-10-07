#include <iomanip>
#include <sstream>

#include "json.hpp"

namespace jsonlite {
namespace {

void write_escaped(std::ostringstream& out, const std::string& text) {
    out << '"';
    for (const char c : text) {
        switch (c) {
            case '"': out << "\\\""; break;
            case '\\': out << "\\"; break;
            case '\n': out << "\\n"; break;
            case '\t': out << "\\t"; break;
            default: out << c; break;
        }
    }
    out << '"';
}

void write(std::ostringstream& out, const Json& value) {
    switch (value.type()) {
        case Json::Type::Null: out << "null"; break;
        case Json::Type::Bool: out << (value.as_bool() ? "true" : "false"); break;
        case Json::Type::Number: out << std::setprecision(15) << value.as_number(); break;
        case Json::Type::String: write_escaped(out, value.as_string()); break;
        case Json::Type::Array: {
            out << '[';
            bool first = true;
            for (const Json& item : value.items()) {
                if (!first) {
                    out << ',';
                }
                first = false;
                write(out, item);
            }
            out << ']';
            break;
        }
        case Json::Type::Object: {
            out << '{';
            bool first = true;
            for (const auto& [key, item] : value.fields()) {
                if (!first) {
                    out << ',';
                }
                first = false;
                write_escaped(out, key);
                out << ':';
                write(out, item);
            }
            out << '}';
            break;
        }
    }
}

}  // namespace

std::string Json::dump() const {
    std::ostringstream out;
    write(out, *this);
    return out.str();
}

}  // namespace jsonlite
