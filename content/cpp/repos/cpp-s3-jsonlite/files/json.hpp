#pragma once
#include <cstddef>
#include <expected>
#include <map>
#include <memory>
#include <string>
#include <string_view>
#include <vector>

namespace jsonlite {

struct ParseError {
    std::size_t offset;
    std::string message;
};

// An immutable JSON value. Copies share one node, so copying is cheap and a value never changes
// after it has been built.
class Json {
public:
    enum class Type { Null, Bool, Number, String, Array, Object };
    using Array = std::vector<Json>;
    using Object = std::map<std::string, Json>;

    Json();
    Json(std::nullptr_t);
    Json(bool value);
    Json(int value);
    Json(double value);
    Json(const char* value);
    Json(std::string value);
    Json(Array items);
    Json(Object fields);

    Type type() const;
    bool is_null() const { return type() == Type::Null; }

    // The typed accessors return a neutral value (false, 0, "", empty) when the type does not match.
    bool as_bool() const;
    double as_number() const;
    const std::string& as_string() const;
    const Array& items() const;
    const Object& fields() const;

    // Out-of-range indexes and missing keys give a shared null value, never an error.
    const Json& operator[](std::size_t index) const;
    const Json& operator[](const std::string& key) const;

    bool operator==(const Json& other) const;

    std::string dump() const;
    static std::expected<Json, ParseError> parse(std::string_view text);

private:
    struct Node;
    static const std::shared_ptr<const Node>& null_node();

    std::shared_ptr<const Node> node_;
};

}  // namespace jsonlite
