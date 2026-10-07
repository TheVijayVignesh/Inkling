#include "inventory.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void inv_init(Inventory *inv) {
    inv->count = 0;
}

int inv_add(Inventory *inv, const char *name, Kind kind, unsigned stock, int price_cents) {
    if (inv->count == sizeof inv->items / sizeof inv->items[0]) {
        return -1;
    }
    Item *it = &inv->items[inv->count++];
    snprintf(it->name, sizeof it->name, "%s", name);
    it->kind = kind;
    it->stock = stock;
    it->price_cents = price_cents;
    return 0;
}

int inv_cmp_name(const void *a, const void *b) {
    const Item *x = a;
    const Item *y = b;
    return strcmp(x->name, y->name);
}

int inv_cmp_stock(const void *a, const void *b) {
    const Item *x = a;
    const Item *y = b;
    return (int)(x->stock - y->stock);
}

void inv_sort(Inventory *inv, Compare cmp) {
    qsort(inv->items, inv->count, sizeof inv->items[0], cmp);
}

Item inv_cheapest(const Inventory *inv) {
    Item best = {"", KIND_TOOL, 0, 0};
    for (size_t i = 0; i < inv->count; i++) {
        if (i == 0 || inv->items[i].price_cents < best.price_cents) {
            best = inv->items[i];
        }
    }
    return best;
}

const char *kind_label(Kind k) {
    switch (k) {
    case KIND_TOOL:
        return "tool";
    case KIND_PART:
        return "part";
    case KIND_CONSUMABLE:
        return "consumable";
    }
    return "unknown";
}
