#include <iostream>

#include "inventory.hpp"

static void print_line(const Item& item) {
    std::cout << item.sku << " " << item.name << " x" << item.quantity << " @" << item.price_cents << "c\n";
}

int main() {
    Inventory inv;
    inv.add({"B-10", "bolt", 120, 5});
    inv.add({"N-20", "nut", 80, 3});
    inv.add({"W-30", "washer", 15, 2});
    inv.add({"B-10", "bolt", 30, 6});

    if (!inv.remove("N-20", 100)) {
        std::cout << "cannot remove 100 nuts\n";
    }
    inv.remove("W-30", 15);

    for (const char* sku : {"B-10", "N-20", "W-30"}) {
        if (const Item* item = inv.lookup(sku)) {
            print_line(*item);
        } else {
            std::cout << sku << " out of stock\n";
        }
    }
    const int value = inv.total_value_cents();
    std::cout << "value " << value << "c\n";
    for (const auto& sku : inv.low_stock(100)) {
        std::cout << "low " << sku << "\n";
    }
    return 0;
}
