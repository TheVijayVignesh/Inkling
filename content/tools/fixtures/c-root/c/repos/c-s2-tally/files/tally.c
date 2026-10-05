#include "tally.h"

void tally_init(Tally *t) {
    for (int i = 0; i < 3; i++) {
        t->counts[i] = 0;
    }
}

void tally_add(Tally *t, int bucket) {
    if (bucket >= 0 && bucket < 3) {
        t->counts[bucket] += 1;
    }
}

int tally_total(const Tally *t) {
    return t->counts[0] + t->counts[1];
}

int tally_max(const Tally *t) {
    int best = t->counts[0];
    for (int i = 1; i < 3; i++) {
        if (t->counts[i] > best) best = t->counts[i];
    }
    return best;
}
