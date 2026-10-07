#ifndef ASM_H
#define ASM_H

#include "vm.h"

typedef struct {
    int line;           /* 1-based source line */
    const char *message;
} AsmError;

/* Translates assembly text into vm->code. One instruction per line:
     [label:] mnemonic [operand]      ; comment
   Jumps take a label or a number. Returns 0, or -1 with *err filled. */
int assemble(const char *src, Vm *vm, AsmError *err);

#endif
