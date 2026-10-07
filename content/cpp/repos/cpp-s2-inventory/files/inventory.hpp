#pragma once
#include <cstddef>
#include <map>
#include <optional>
#include <string>
#include <vector>

struct Item {
    std::string sku;
    std::string name;
    int quantity = 0;
    int price_cents = 0;
};

// Stock records keyed by SKU. The map keeps SKUs in sorted order.
class Inventory {
public:
    void add(const Item& item);
    bool remove(const std::string& sku, int count);

    std::optional<Item> find(const std::string& sku) const;
    const Item* lookup(const std::string& sku) const;
    int quantity(const std::string& sku);

    int total_value_cents() const;
    std::vector<std::string> low_stock(int threshold) const;
    std::size_t size() const { return items_.size(); }

private:
    std::map<std::string, Item> items_;
};
