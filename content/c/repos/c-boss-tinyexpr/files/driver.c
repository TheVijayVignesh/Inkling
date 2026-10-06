/* Inkling driver (not part of tinyexpr): evaluates a table of expressions and
   prints each result next to the value worked out by hand.
   Build with -DTE_POW_FROM_RIGHT so that "^" groups from the right. */
#include <stdio.h>
#include "tinyexpr.h"

struct row {
    const char *text;
    const char *expected;
};

int main(void) {
    const struct row rows[] = {
        {"2^3^2", "512"},
        {"-2^2", "-4"},
        {"(-2)^2", "4"},
        {"(-1)^0", "1"},
        {"(-5)^0", "1"},
        {"(!0)^0", "1"},
        {"2^-3^4", "4.1359e-25"},
        {"-2^-3^-4", "-0.991479"},
    };
    for (size_t i = 0; i < sizeof rows / sizeof rows[0]; i++) {
        int err = 0;
        double v = te_interp(rows[i].text, &err);
        printf("%-9s = %-12g expected %s\n", rows[i].text, v, rows[i].expected);
    }
    return 0;
}
