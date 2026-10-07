#include <stdio.h>

#include "inventory.h"

static void show(const char *title, const Inventory *inv) {
    printf("%s\n", title);
    for (size_t i = 0; i < inv->count; i++) {
        const Item *it = &inv->items[i];
        printf("  %-8s %-10s %10u %5d\n", it->name, kind_label(it->kind), it->stock, it->price_cents);
    }
}

int main(void) {
    Inventory inv;
    inv_init(&inv);
    inv_add(&inv, "washer", KIND_PART, 3000000000u, 2);
    inv_add(&inv, "hammer", KIND_TOOL, 12, 1599);
    inv_add(&inv, "glue", KIND_CONSUMABLE, 40, 350);
    inv_add(&inv, "bolt", KIND_PART, 250, 15);

    inv_sort(&inv, inv_cmp_name);
    show("by name", &inv);

    inv_sort(&inv, inv_cmp_stock);
    show("by stock", &inv);

    Item cheapest = inv_cheapest(&inv);
    cheapest.stock = 0;
    printf("cheapest: %s (%d)\n", cheapest.name, cheapest.price_cents);
    return 0;
}
