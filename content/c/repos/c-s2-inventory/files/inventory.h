#ifndef INVENTORY_H
#define INVENTORY_H

#include <stddef.h>

typedef enum { KIND_TOOL, KIND_PART, KIND_CONSUMABLE } Kind;

typedef struct {
    char name[12];
    Kind kind;
    unsigned stock;
    int price_cents;
} Item;

typedef struct {
    Item items[6];
    size_t count;
} Inventory;

typedef int (*Compare)(const void *, const void *);

void inv_init(Inventory *inv);
int inv_add(Inventory *inv, const char *name, Kind kind, unsigned stock, int price_cents);
void inv_sort(Inventory *inv, Compare cmp);
int inv_cmp_name(const void *a, const void *b);
int inv_cmp_stock(const void *a, const void *b);
Item inv_cheapest(const Inventory *inv);
const char *kind_label(Kind k);

#endif
