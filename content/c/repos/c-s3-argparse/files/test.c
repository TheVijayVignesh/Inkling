#include <assert.h>
#include <stdio.h>
#include <string.h>

#include "args.h"
#include "config.h"

static Config cfg;
static const Option OPTS[] = {
    OPT_FLAG_('v', "verbose", cfg.verbose, "print more"),
    OPT_INT_('n', "count", cfg.count, "how many times"),
    OPT_STR_('o', "output", cfg.output, "output file"),
};

static ArgsResult parse(int argc, char **argv) {
    config_init(&cfg);
    return args_parse(OPTS, ARRAY_LEN(OPTS), argc, argv);
}

static void test_flags_and_values(void) {
    char *argv[] = {"t", "-v", "-n7", "--output", "x.out", "file"};
    ArgsResult r = parse(6, argv);
    assert(r.status == ARGS_OK && cfg.verbose == 1 && cfg.count == 7);
    assert(strcmp(cfg.output, "x.out") == 0);
    assert(r.first_positional == 5);
}

static void test_missing_value(void) {
    char *argv[] = {"t", "--count"};
    assert(parse(2, argv).status == ARGS_MISSING_VALUE);
}

static void test_bad_number(void) {
    char *argv[] = {"t", "-n", "12x"};
    assert(parse(3, argv).status == ARGS_BAD_VALUE);
}

static void test_double_dash_ends_options(void) {
    char *argv[] = {"t", "--", "-v"};
    ArgsResult r = parse(3, argv);
    assert(r.status == ARGS_OK && cfg.verbose == 0 && r.first_positional == 2);
}

static void test_long_names_are_exact(void) {
    char *argv[] = {"t", "--verb"};
    assert(parse(2, argv).status == ARGS_UNKNOWN);
}

int main(void) {
    test_flags_and_values();
    puts("ok flags_and_values");
    test_missing_value();
    puts("ok missing_value");
    test_bad_number();
    puts("ok bad_number");
    test_double_dash_ends_options();
    puts("ok double_dash_ends_options");
    test_long_names_are_exact();
    puts("ok long_names_are_exact");
    return 0;
}
