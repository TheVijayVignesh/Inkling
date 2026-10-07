#include "inventory.hpp"

void Inventory::add(const Item& item) {
    auto it = items_.find(item.sku);
    if (it == items_.end()) {
        items_.emplace(item.sku, item);
        return;
    }
    it->second.quantity += item.quantity;
    it->second.price_cents = item.price_cents;
}

bool Inventory::remove(const std::string& sku, int count) {
    auto it = items_.find(sku);
    if (it == items_.end() || it->second.quantity < count) {
        return false;
    }
    it->second.quantity -= count;
    if (it->second.quantity == 0) {
        items_.erase(it);
    }
    return true;
}

std::optional<Item> Inventory::find(const std::string& sku) const {
    auto it = items_.find(sku);
    if (it == items_.end()) {
        return std::nullopt;
    }
    return it->second;
}

const Item* Inventory::lookup(const std::string& sku) const {
    auto it = items_.find(sku);
    return it == items_.end() ? nullptr : &it->second;
}

int Inventory::quantity(const std::string& sku) {
    return items_[sku].quantity;
}

int Inventory::total_value_cents() const {
    int total = 0;
    for (const auto& [sku, item] : items_) {
        total += item.quantity * item.price_cents;
    }
    return total;
}

std::vector<std::string> Inventory::low_stock(int threshold) const {
    std::vector<std::string> out;
    for (const auto& [sku, item] : items_) {
        if (item.quantity < threshold) {
            out.push_back(sku);
        }
    }
    return out;
}
