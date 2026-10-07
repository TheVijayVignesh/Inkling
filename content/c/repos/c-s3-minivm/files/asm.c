#include "asm.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_LABELS 8
#define LINE_MAX_LEN 80

typedef struct {
    char name[16];
    size_t addr;
} Label;

typedef struct {
    Label labels[MAX_LABELS];
    size_t nlabels;
} Symbols;

static int find_op(const char *name) {
    for (int op = 0; op < OP_COUNT; op++) {
        if (strcmp(op_name(op), name) == 0) {
            return op;
        }
    }
    return -1;
}

static const Label *find_label(const Symbols *syms, const char *name) {
    for (size_t i = 0; i < syms->nlabels; i++) {
        if (strcmp(syms->labels[i].name, name) == 0) {
            return &syms->labels[i];
        }
    }
    return NULL;
}

static int emit(Vm *vm, int cell) {
    if (vm->len >= CODE_MAX) {
        return -1;
    }
    vm->code[vm->len++] = cell;
    return 0;
}

/* One pass over the source. With emit_code == 0 it only records label addresses. */
static int scan(const char *src, Vm *vm, Symbols *syms, int emit_code, AsmError *err) {
    size_t addr = 0;
    int lineno = 0;
    while (*src != '\0') {
        char line[LINE_MAX_LEN];
        size_t len = strcspn(src, "\n");
        snprintf(line, sizeof line, "%.*s", (int)len, src);
        src += len;
        if (*src == '\n') {
            src++;
        }
        lineno++;
        err->line = lineno;

        char *semi = strchr(line, ';');
        if (semi != NULL) {
            *semi = '\0';
        }
        char word[LINE_MAX_LEN] = "";
        char arg[LINE_MAX_LEN] = "";
        int got = sscanf(line, "%79s %79s", word, arg);
        if (got < 1) {
            continue;
        }
        size_t wlen = strlen(word);
        if (word[wlen - 1] == ':') {
            word[wlen - 1] = '\0';
            if (!emit_code) {
                if (syms->nlabels == MAX_LABELS || wlen > sizeof syms->labels[0].name) {
                    err->message = "too many or too long labels";
                    return -1;
                }
                snprintf(syms->labels[syms->nlabels].name, sizeof syms->labels[0].name, "%s", word);
                syms->labels[syms->nlabels++].addr = addr;
            }
            got = sscanf(line + strlen(word) + 1, "%79s %79s", word, arg);
            if (got < 1) {
                continue;
            }
        }
        int op = find_op(word);
        if (op < 0) {
            err->message = "unknown mnemonic";
            return -1;
        }
        if (op_has_operand(op) && arg[0] == '\0') {
            err->message = "missing operand";
            return -1;
        }
        if (emit_code) {
            int operand = 0;
            if (op_has_operand(op)) {
                const Label *lab = find_label(syms, arg);
                operand = lab != NULL ? (int)lab->addr : atoi(arg);
            }
            if (emit(vm, op) != 0 || (op_has_operand(op) && emit(vm, operand) != 0)) {
                err->message = "program too long";
                return -1;
            }
        }
        addr++;
    }
    return 0;
}

int assemble(const char *src, Vm *vm, AsmError *err) {
    Symbols syms = {{{"", 0}}, 0};
    vm->len = 0;
    if (scan(src, vm, &syms, 0, err) != 0) {
        return -1;
    }
    return scan(src, vm, &syms, 1, err);
}
