#ifndef VM_H
#define VM_H

#include <stddef.h>

/* A tiny stack machine. Programs are arrays of int cells: an opcode, then one operand cell for
   PUSH, JMP and JZ. */

typedef enum {
    OP_HALT,
    OP_PUSH,
    OP_ADD,
    OP_SUB,
    OP_MUL,
    OP_DUP,
    OP_DROP,
    OP_SWAP,
    OP_JMP,
    OP_JZ,
    OP_PRINT,
    OP_COUNT
} Opcode;

typedef enum {
    VM_OK,
    VM_HALTED,
    VM_STACK_OVERFLOW,
    VM_STACK_UNDERFLOW,
    VM_BAD_OPCODE,
    VM_BAD_JUMP,
    VM_STEP_LIMIT
} VmStatus;

#define STACK_MAX 8
#define CODE_MAX 64

typedef struct {
    int code[CODE_MAX];
    size_t len;
    int stack[STACK_MAX];
    size_t sp;
    size_t pc;
    unsigned long steps;
} Vm;

typedef VmStatus (*OpFn)(Vm *vm);

/* vm.c */
void vm_init(Vm *vm);
VmStatus vm_push(Vm *vm, int value);
VmStatus vm_pop(Vm *vm, int *out);
VmStatus vm_run(Vm *vm, unsigned long max_steps);
const char *vm_status_name(VmStatus s);

/* ops.c: one handler per opcode, looked up by number */
extern const OpFn OP_TABLE[OP_COUNT];
const char *op_name(int op);
int op_has_operand(int op);

#endif
