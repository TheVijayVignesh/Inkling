#include <stdio.h>
#include "tally.h"

int main(void) {
    Tally t;
    tally_init(&t);
    tally_add(&t, 0);
    tally_add(&t, 2);
    tally_add(&t, 2);
    printf("total=%d max=%d\n", tally_total(&t), tally_max(&t));
    return 0;
}
