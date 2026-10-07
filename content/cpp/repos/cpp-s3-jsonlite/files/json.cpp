#include "json.hpp"

#include <utility>
#include <variant>

namespace jsonlite {

struct Json::Node {
    std::variant<std::nullptr_t, bool, double, std::string, Json::Array, Json::Object> value;
};

const std::shared_ptr<const Json::Node>& Json::null_node() {
    static const auto node = std::make_shared<const Node>(Node{nullptr});
    return node;
}

Json::Json() : node_(null_node()) {}
Json::Json(std::nullptr_t) : node_(null_node()) {}
Json::Json(bool value) : node_(std::make_shared<const Node>(Node{value})) {}
Json::Json(int value) : node_(std::make_shared<const Node>(Node{static_cast<double>(value)})) {}
Json::Json(double value) : node_(std::make_shared<const Node>(Node{value})) {}
Json::Json(const char* value) : node_(std::make_shared<const Node>(Node{std::string(value)})) {}
Json::Json(std::string value) : node_(std::make_shared<const Node>(Node{std::move(value)})) {}
Json::Json(Array items) : node_(std::make_shared<const Node>(Node{std::move(items)})) {}
Json::Json(Object fields) : node_(std::make_shared<const Node>(Node{std::move(fields)})) {}

Json::Type Json::type() const {
    return static_cast<Type>(node_->value.index());
}

bool Json::as_bool() const {
    const bool* p = std::get_if<bool>(&node_->value);
    return p != nullptr && *p;
}

double Json::as_number() const {
    const double* p = std::get_if<double>(&node_->value);
    return p != nullptr ? *p : 0.0;
}

const std::string& Json::as_string() const {
    static const std::string empty;
    const std::string* p = std::get_if<std::string>(&node_->value);
    return p != nullptr ? *p : empty;
}

const Json::Array& Json::items() const {
    static const Array empty;
    const Array* p = std::get_if<Array>(&node_->value);
    return p != nullptr ? *p : empty;
}

const Json::Object& Json::fields() const {
    static const Object empty;
    const Object* p = std::get_if<Object>(&node_->value);
    return p != nullptr ? *p : empty;
}

const Json& Json::operator[](std::size_t index) const {
    static const Json null_json;
    const Array& list = items();
    return index < list.size() ? list[index] : null_json;
}

const Json& Json::operator[](const std::string& key) const {
    static const Json null_json;
    const Object& map = fields();
    auto it = map.find(key);
    return it != map.end() ? it->second : null_json;
}

bool Json::operator==(const Json& other) const {
    return node_ == other.node_ || node_->value == other.node_->value;
}

}  // namespace jsonlite
