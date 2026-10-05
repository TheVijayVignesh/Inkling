#ifndef TALLY_H
#define TALLY_H

typedef struct {
    int counts[3];
} Tally;

void tally_init(Tally *t);
void tally_add(Tally *t, int bucket);
int tally_total(const Tally *t);
int tally_max(const Tally *t);

#endif
